import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ═══════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  tenant_id: string;
  roles: { id: string; name: string }[];
  branches: { id: string; name: string }[];
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  currency: string;
  gstin?: string;
  status: string;
}

export interface MenuItem {
  id: string;
  name: string;
  slug?: string;
  price: number;
  cost_price?: number;
  food_type: 'veg' | 'non_veg' | 'egg' | 'vegan';
  image?: string;
  tax_rate?: number;
  tax_inclusive?: boolean;
  is_available: boolean;
  kitchen_section?: string;
  preparation_time?: number;
  category_id?: string;
  variants: MenuItemVariant[];
  modifier_groups?: ModifierGroup[];
}

export interface MenuItemVariant {
  id: string;
  name: string;
  price: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  min_selections: number;
  max_selections: number;
  is_required: boolean;
  modifiers: Modifier[];
}

export interface Modifier {
  id: string;
  name: string;
  price: number;
}

export interface MenuCategory {
  id: string;
  name: string;
  slug?: string;
  image?: string;
  parent_id?: string | null;
  sort_order?: number;
  is_active?: boolean;
  items: MenuItem[];
}

export interface CartItem {
  id: string; // unique cart line ID
  menu_item_id: string;
  variant_id?: string;
  name: string;
  variant_name?: string;
  quantity: number;
  unit_price: number;
  modifiers: { id: string; name: string; price: number }[];
  notes?: string;
  total: number;
}

export interface OrderData {
  id: string;
  order_number: string;
  type: string;
  status: string;
  payment_status: string;
  table_id?: string;
  items: any[];
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  grand_total: number;
  table?: { id: string; name: string; number: string };
  customer?: { id: string; name: string; phone: string };
}

export interface TableData {
  id: string;
  name: string;
  number: string;
  capacity: number;
  status: 'free' | 'occupied' | 'reserved' | 'blocked';
  shape: string;
  position_x: number;
  position_y: number;
  occupied_at?: string;
  current_order_id?: string;
}

export interface FloorData {
  id: string;
  name: string;
  tables: TableData[];
}

// ═══════════════════════════════════════════════════
// Auth Store
// ═══════════════════════════════════════════════════

interface AuthState {
  user: User | null;
  tenant: Tenant | null;
  token: string | null;
  activeBranchId: string | null;
  setAuth: (token: string, user: any) => void;
  setActiveBranch: (branchId: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  hasRole: (role: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      tenant: null,
      token: null,
      activeBranchId: null,

      setAuth: (token, user) => {
        localStorage.setItem('auth_token', token);
        set({
          user,
          tenant: user.tenant || null,
          token,
          activeBranchId: user.branches?.[0]?.id || 'branch-001',
        });
      },

      setActiveBranch: (branchId) => set({ activeBranchId: branchId }),

      logout: () => {
        localStorage.removeItem('auth_token');
        set({ user: null, tenant: null, token: null, activeBranchId: null });
      },

      isAuthenticated: () => !!get().token,

      hasRole: (role) => {
        const user = get().user;
        return user?.roles?.some((r) => r.name === role) ?? false;
      },
    }),
    { name: 'auth-storage' }
  )
);

// ═══════════════════════════════════════════════════
// POS Cart Store
// ═══════════════════════════════════════════════════

interface CartState {
  items: CartItem[];
  orderType: 'dine_in' | 'takeaway' | 'delivery' | 'self_pickup';
  selectedTableId: string | null;
  customerId: string | null;
  discountType: string | null;
  discountValue: number;
  discountReason: string;
  notes: string;
  currentOrderId: string | null;

  // Actions
  addItem: (item: MenuItem, variant?: MenuItemVariant, modifiers?: Modifier[], notes?: string) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  setOrderType: (type: 'dine_in' | 'takeaway' | 'delivery' | 'self_pickup') => void;
  setTable: (tableId: string | null) => void;
  setCustomer: (customerId: string | null) => void;
  setDiscount: (type: string | null, value: number, reason?: string) => void;
  setNotes: (notes: string) => void;
  setCurrentOrderId: (orderId: string | null) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getTaxAmount: () => number;
  getDiscountAmount: () => number;
  getGrandTotal: () => number;
  getItemCount: () => number;
}

let cartIdCounter = 0;

export const useCartStore = create<CartState>()((set, get) => ({
  items: [],
  orderType: 'dine_in',
  selectedTableId: null,
  customerId: null,
  discountType: null,
  discountValue: 0,
  discountReason: '',
  notes: '',
  currentOrderId: null,

  addItem: (item, variant, modifiers = [], notes) => {
    const modifierTotal = modifiers.reduce((sum, m) => sum + m.price, 0);
    const unitPrice = (variant?.price ?? item.price) + modifierTotal;

    // Check if same item+variant+modifiers already in cart
    const existingIndex = get().items.findIndex(
      (ci) =>
        ci.menu_item_id === item.id &&
        ci.variant_id === (variant?.id || undefined) &&
        JSON.stringify(ci.modifiers) === JSON.stringify(modifiers.map((m) => ({ id: m.id, name: m.name, price: m.price })))
    );

    if (existingIndex >= 0) {
      // Increment quantity
      set((state) => {
        const newItems = [...state.items];
        newItems[existingIndex] = {
          ...newItems[existingIndex],
          quantity: newItems[existingIndex].quantity + 1,
          total: unitPrice * (newItems[existingIndex].quantity + 1),
        };
        return { items: newItems };
      });
    } else {
      const cartItem: CartItem = {
        id: `cart-${++cartIdCounter}-${Date.now()}`,
        menu_item_id: item.id,
        variant_id: variant?.id,
        name: item.name,
        variant_name: variant?.name,
        quantity: 1,
        unit_price: unitPrice,
        modifiers: modifiers.map((m) => ({ id: m.id, name: m.name, price: m.price })),
        notes,
        total: unitPrice,
      };
      set((state) => ({ items: [...state.items, cartItem] }));
    }
  },

  removeItem: (cartItemId) => {
    set((state) => ({ items: state.items.filter((i) => i.id !== cartItemId) }));
  },

  updateQuantity: (cartItemId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(cartItemId);
      return;
    }
    set((state) => ({
      items: state.items.map((i) =>
        i.id === cartItemId ? { ...i, quantity, total: i.unit_price * quantity } : i
      ),
    }));
  },

  setOrderType: (type) => set({ orderType: type }),
  setTable: (tableId) => set({ selectedTableId: tableId }),
  setCustomer: (customerId) => set({ customerId }),
  setDiscount: (type, value, reason = '') => set({ discountType: type, discountValue: value, discountReason: reason }),
  setNotes: (notes) => set({ notes }),
  setCurrentOrderId: (orderId) => set({ currentOrderId: orderId }),

  clearCart: () =>
    set({
      items: [],
      selectedTableId: null,
      customerId: null,
      discountType: null,
      discountValue: 0,
      discountReason: '',
      notes: '',
      currentOrderId: null,
    }),

  getSubtotal: () => get().items.reduce((sum, i) => sum + i.total, 0),

  getTaxAmount: () => {
    // Simplified — real calc should use per-item tax rates
    return get().getSubtotal() * 0.05; // Default 5% GST
  },

  getDiscountAmount: () => {
    const { discountType, discountValue } = get();
    const subtotal = get().getSubtotal();
    if (discountType === 'percentage') {
      return (subtotal * discountValue) / 100;
    }
    if (discountType === 'flat') {
      return discountValue;
    }
    return 0;
  },

  getGrandTotal: () => {
    const subtotal = get().getSubtotal();
    const discount = get().getDiscountAmount();
    return Math.round(subtotal - discount);
  },

  getItemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
}));
