'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Search, ShoppingCart, Plus, Minus, Trash2, ChevronDown, Users, Send, Pause, Receipt, SplitSquareHorizontal, Percent, X, ArrowRightLeft } from 'lucide-react';
import { menuApi, orderApi } from '@/lib/api';
import { useCartStore, useAuthStore, type MenuCategory, type MenuItem } from '@/lib/store';
import { cn, formatCurrency, getFoodTypeIcon } from '@/lib/utils';
import PaymentModal from '@/components/payment-modal';

// ── Demo Menu Data (works without backend) ─────────────
const DEMO_MENU: MenuCategory[] = [
  {
    id: 'cat-1', name: 'Starters', parent_id: null, sort_order: 1, is_active: true,
    items: [
      { id: 'item-1', name: 'Paneer Tikka', price: 249, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-2', name: 'Chicken 65', price: 299, food_type: 'non_veg', is_available: true, variants: [] },
      { id: 'item-3', name: 'Veg Spring Roll', price: 179, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-4', name: 'Fish Fingers', price: 349, food_type: 'non_veg', is_available: true, variants: [] },
      { id: 'item-5', name: 'Masala Papad', price: 79, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-6', name: 'Tandoori Mushroom', price: 219, food_type: 'veg', is_available: true, variants: [] },
    ],
  },
  {
    id: 'cat-2', name: 'Main Course', parent_id: null, sort_order: 2, is_active: true,
    items: [
      { id: 'item-7', name: 'Butter Chicken', price: 349, food_type: 'non_veg', is_available: true, variants: [] },
      { id: 'item-8', name: 'Dal Makhani', price: 249, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-9', name: 'Paneer Butter Masala', price: 279, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-10', name: 'Chicken Biryani', price: 329, food_type: 'non_veg', is_available: true, variants: [] },
      { id: 'item-11', name: 'Veg Biryani', price: 249, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-12', name: 'Kadhai Paneer', price: 269, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-13', name: 'Mutton Rogan Josh', price: 429, food_type: 'non_veg', is_available: true, variants: [] },
      { id: 'item-14', name: 'Chole Bhature', price: 199, food_type: 'veg', is_available: true, variants: [] },
    ],
  },
  {
    id: 'cat-3', name: 'Breads', parent_id: null, sort_order: 3, is_active: true,
    items: [
      { id: 'item-15', name: 'Butter Naan', price: 59, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-16', name: 'Garlic Naan', price: 79, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-17', name: 'Tandoori Roti', price: 39, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-18', name: 'Laccha Paratha', price: 69, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-19', name: 'Cheese Naan', price: 99, food_type: 'veg', is_available: true, variants: [] },
    ],
  },
  {
    id: 'cat-4', name: 'Beverages', parent_id: null, sort_order: 4, is_active: true,
    items: [
      { id: 'item-20', name: 'Masala Chai', price: 49, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-21', name: 'Cold Coffee', price: 129, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-22', name: 'Fresh Lime Soda', price: 89, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-23', name: 'Mango Lassi', price: 109, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-24', name: 'Mineral Water', price: 29, food_type: 'veg', is_available: true, variants: [] },
    ],
  },
  {
    id: 'cat-5', name: 'Desserts', parent_id: null, sort_order: 5, is_active: true,
    items: [
      { id: 'item-25', name: 'Gulab Jamun', price: 99, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-26', name: 'Rasmalai', price: 129, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-27', name: 'Brownie with Ice Cream', price: 179, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-28', name: 'Kulfi', price: 89, food_type: 'veg', is_available: true, variants: [] },
    ],
  },
  {
    id: 'cat-6', name: 'Chinese', parent_id: null, sort_order: 6, is_active: true,
    items: [
      { id: 'item-29', name: 'Veg Fried Rice', price: 199, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-30', name: 'Chicken Fried Rice', price: 249, food_type: 'non_veg', is_available: true, variants: [] },
      { id: 'item-31', name: 'Veg Hakka Noodles', price: 189, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-32', name: 'Chilli Chicken', price: 279, food_type: 'non_veg', is_available: true, variants: [] },
      { id: 'item-33', name: 'Manchurian Dry', price: 219, food_type: 'veg', is_available: true, variants: [] },
      { id: 'item-34', name: 'Sweet Corn Soup', price: 149, food_type: 'veg', is_available: true, variants: [] },
    ],
  },
];

let demoOrderCounter = 1000;

export default function POSPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [showOrderTypeSelector, setShowOrderTypeSelector] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const { activeBranchId } = useAuthStore();
  const cart = useCartStore();

  // Fetch menu data — fallback to demo data if backend is down
  const { data: categories = [], isLoading } = useQuery<MenuCategory[]>({
    queryKey: ['pos-menu', activeBranchId],
    queryFn: async () => {
      try {
        const res = await menuApi.getPosMenu(activeBranchId || undefined);
        return res.data;
      } catch {
        return DEMO_MENU;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  // Search items (search across all demo categories if backend is down)
  const filteredBySearch = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const all = categories.flatMap((c) => c.items || []);
    return all.filter((i) => i.name.toLowerCase().includes(q));
  }, [categories, searchQuery]);

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: (data: any) => orderApi.create(data),
    onSuccess: (res) => {
      toast.success(`Order #${res.data.order_number} created!`);
      cart.setCurrentOrderId(res.data.id);
    },
    onError: () => toast.error('Failed to create order'),
  });

  // Place order (send to kitchen)
  const placeOrderMutation = useMutation({
    mutationFn: (orderId: string) => orderApi.place(orderId),
    onSuccess: () => {
      toast.success('Order sent to kitchen! 🍳');
      cart.clearCart();
    },
    onError: () => toast.error('Failed to place order'),
  });

  // Set first category as default
  useEffect(() => {
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0].id);
    }
  }, [categories, selectedCategory]);

  // Current category items
  const currentItems: MenuItem[] = useMemo(() => {
    if (searchQuery.trim()) return filteredBySearch;
    const cat = categories.find((c) => c.id === selectedCategory);
    return cat?.items || [];
  }, [categories, selectedCategory, searchQuery, filteredBySearch]);

  // Handle item tap
  const handleItemTap = useCallback(
    (item: MenuItem) => {
      if (item.variants?.length > 0) {
        // TODO: Show variant selector modal
        // For now, add base item
        cart.addItem(item);
      } else {
        cart.addItem(item);
      }
      // Haptic-like feedback
      toast.success(`${item.name} added`, { duration: 800, icon: '✓' });
    },
    [cart]
  );

  // Submit order — opens payment modal first
  const handlePlaceOrder = useCallback(async () => {
    if (cart.items.length === 0) return;
    setShowPaymentModal(true);
  }, [cart.items.length]);

  // Called after payment is completed
  const handlePaymentComplete = useCallback(async (paymentData: any) => {
    try {
      const orderData = {
        branch_id: activeBranchId,
        type: cart.orderType,
        table_id: cart.selectedTableId,
        customer_id: cart.customerId,
        items: cart.items.map((i) => ({
          menu_item_id: i.menu_item_id,
          variant_id: i.variant_id,
          quantity: i.quantity,
          modifiers: i.modifiers,
          notes: i.notes,
        })),
        notes: cart.notes,
        payment: paymentData,
      };

      try {
        const res = await orderApi.create(orderData);
        await orderApi.place(res.data.id);
        toast.success(`Order #${res.data.order_number} sent to kitchen! 🍳`);
      } catch {
        // Demo mode — simulate order placement
        demoOrderCounter++;
        toast.success(`Order #ORD-${demoOrderCounter} sent to kitchen! 🍳`, { duration: 3000 });
      }
      cart.clearCart();
    } catch (err: any) {
      toast.error('Failed to place order');
    }
  }, [cart, activeBranchId]);

  const orderTypes = [
    { key: 'dine_in', label: 'Dine In', icon: '🍽️' },
    { key: 'takeaway', label: 'Takeaway', icon: '🥡' },
    { key: 'delivery', label: 'Delivery', icon: '🛵' },
    { key: 'self_pickup', label: 'Pickup', icon: '🏃' },
  ] as const;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-surface-50">
      {/* ── Top Bar ─────────────────────────────── */}
      <header className="bg-white border-b border-surface-200 px-4 py-2 flex items-center gap-3 safe-area-top shrink-0">
        {/* Order Type Selector */}
        <button
          onClick={() => setShowOrderTypeSelector(!showOrderTypeSelector)}
          className="btn-ghost text-xs gap-1 px-2 min-h-[36px]"
        >
          {orderTypes.find((t) => t.key === cart.orderType)?.icon}
          {orderTypes.find((t) => t.key === cart.orderType)?.label}
          <ChevronDown size={14} />
        </button>

        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={18} />
          <input
            ref={searchRef}
            type="text"
            placeholder="Search menu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10 py-2 min-h-[36px] text-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              <X size={16} className="text-surface-400" />
            </button>
          )}
        </div>

        {/* Cart Toggle (mobile) */}
        <button
          onClick={() => setShowCart(!showCart)}
          className="btn-primary relative px-3 min-h-[36px] pos:hidden"
        >
          <ShoppingCart size={18} />
          {cart.getItemCount() > 0 && (
            <span className="absolute -top-1 -right-1 bg-danger text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
              {cart.getItemCount()}
            </span>
          )}
        </button>
      </header>

      {/* Order Type Dropdown */}
      {showOrderTypeSelector && (
        <div className="bg-white border-b border-surface-200 px-4 py-2 flex gap-2 shrink-0">
          {orderTypes.map((type) => (
            <button
              key={type.key}
              onClick={() => {
                cart.setOrderType(type.key);
                setShowOrderTypeSelector(false);
              }}
              className={cn(
                'btn text-xs px-3 min-h-[36px] flex-1',
                cart.orderType === type.key ? 'bg-primary-100 text-primary-700 border border-primary-300' : 'btn-ghost'
              )}
            >
              {type.icon} {type.label}
            </button>
          ))}
        </div>
      )}

      {/* ── Main Content ────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side: Menu */}
        <div className={cn('flex-1 flex flex-col overflow-hidden', showCart && 'hidden pos:flex')}>
          {/* Category Tabs */}
          <div className="bg-white border-b border-surface-100 shrink-0">
            <div className="flex overflow-x-auto scrollbar-hide px-2 py-2 gap-1">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setSearchQuery('');
                  }}
                  className={cn(
                    'px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all',
                    selectedCategory === cat.id
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Item Grid */}
          <div className="flex-1 overflow-y-auto p-3">
            {isLoading ? (
              <div className="grid grid-cols-2 pos:grid-cols-3 lg:grid-cols-4 gap-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="pos-item-btn animate-pulse bg-surface-100 h-24" />
                ))}
              </div>
            ) : currentItems.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-surface-400 text-sm">
                {searchQuery ? 'No items found' : 'No items in this category'}
              </div>
            ) : (
              <div className="grid grid-cols-2 pos:grid-cols-3 lg:grid-cols-4 gap-3">
                {currentItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleItemTap(item)}
                    disabled={!item.is_available}
                    className={cn(
                      'pos-item-btn relative',
                      !item.is_available && 'opacity-40 cursor-not-allowed'
                    )}
                  >
                    {/* Food type indicator */}
                    <span className="absolute top-2 left-2 text-xs">
                      {getFoodTypeIcon(item.food_type)}
                    </span>

                    <span className="font-medium text-sm text-center leading-tight line-clamp-2">
                      {item.name}
                    </span>

                    {item.variants?.length > 0 ? (
                      <span className="text-xs text-surface-500 mt-1">
                        from {formatCurrency(Math.min(item.price, ...item.variants.map((v) => v.price)))}
                      </span>
                    ) : (
                      <span className="text-sm font-semibold text-primary-600 mt-1">
                        {formatCurrency(item.price)}
                      </span>
                    )}

                    {!item.is_available && (
                      <span className="text-[10px] text-red-500 font-medium mt-1">
                        Unavailable
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Cart (always visible on desktop, toggled on mobile) */}
        <div
          className={cn(
            'w-full pos:w-[380px] lg:w-[420px] bg-white border-l border-surface-200 flex flex-col shrink-0',
            !showCart && 'hidden pos:flex'
          )}
        >
          {/* Cart Header */}
          <div className="px-4 py-3 border-b border-surface-100 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-base">Current Order</h2>
              <span className="badge-info">{cart.getItemCount()} items</span>
            </div>

            {/* Back button (mobile) */}
            <button onClick={() => setShowCart(false)} className="btn-ghost px-2 min-h-[32px] pos:hidden">
              <X size={18} />
            </button>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto">
            {cart.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-surface-400">
                <ShoppingCart size={48} strokeWidth={1} />
                <p className="text-sm mt-3">No items added</p>
                <p className="text-xs mt-1">Tap items to add to order</p>
              </div>
            ) : (
              <div className="divide-y divide-surface-100">
                {cart.items.map((item) => (
                  <div key={item.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm leading-tight truncate">{item.name}</p>
                        {item.variant_name && (
                          <p className="text-xs text-surface-500">{item.variant_name}</p>
                        )}
                        {item.modifiers.length > 0 && (
                          <p className="text-xs text-surface-400 mt-0.5">
                            + {item.modifiers.map((m) => m.name).join(', ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-xs text-amber-600 italic mt-0.5">📝 {item.notes}</p>
                        )}
                      </div>
                      <p className="font-semibold text-sm whitespace-nowrap">
                        {formatCurrency(item.total)}
                      </p>
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-0">
                        <button
                          onClick={() => cart.updateQuantity(item.id, item.quantity - 1)}
                          className="w-8 h-8 rounded-lg bg-surface-100 flex items-center justify-center active:bg-surface-200"
                        >
                          {item.quantity === 1 ? <Trash2 size={14} className="text-danger" /> : <Minus size={14} />}
                        </button>
                        <span className="w-10 text-center font-semibold text-sm">{item.quantity}</span>
                        <button
                          onClick={() => cart.updateQuantity(item.id, item.quantity + 1)}
                          className="w-8 h-8 rounded-lg bg-surface-100 flex items-center justify-center active:bg-surface-200"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <span className="text-xs text-surface-400">
                        {formatCurrency(item.unit_price)} × {item.quantity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Footer / Totals */}
          {cart.items.length > 0 && (
            <div className="border-t border-surface-200 shrink-0">
              {/* Totals */}
              <div className="px-4 py-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-surface-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(cart.getSubtotal())}</span>
                </div>
                {cart.getDiscountAmount() > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Discount</span>
                    <span>-{formatCurrency(cart.getDiscountAmount())}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-base pt-1 border-t border-surface-100">
                  <span>Total</span>
                  <span className="text-primary-600">{formatCurrency(cart.getGrandTotal())}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="px-4 pb-4 space-y-2 safe-area-bottom">
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => cart.clearCart()} className="btn-ghost text-xs py-2 text-danger">
                    <Trash2 size={14} className="mr-1" /> Clear
                  </button>
                  <button className="btn-outline text-xs py-2">
                    <Pause size={14} className="mr-1" /> Hold
                  </button>
                  <button className="btn-outline text-xs py-2">
                    <Percent size={14} className="mr-1" /> Discount
                  </button>
                </div>

                <button
                  onClick={handlePlaceOrder}
                  disabled={cart.items.length === 0}
                  className="btn-primary w-full py-3.5 text-base font-semibold"
                >
                  <Send size={18} className="mr-2" />
                  Pay & Place Order — {formatCurrency(cart.getGrandTotal())}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        grandTotal={cart.getGrandTotal()}
        orderId={cart.currentOrderId || `ORD-${demoOrderCounter + 1}`}
        orderNumber={`ORD-${demoOrderCounter + 1}`}
        onPaymentSuccess={(paymentData: any) => {
          setShowPaymentModal(false);
          handlePaymentComplete(paymentData);
        }}
      />
    </div>
  );
}
