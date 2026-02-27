'use client';

import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Plus, Search, Edit3, Trash2, X, ChevronDown, ChevronRight,
  UtensilsCrossed, ToggleLeft, ToggleRight, GripVertical,
  Image as ImageIcon, Save, Copy, Tag, Filter,
} from 'lucide-react';
import { cn, formatCurrency, getFoodTypeIcon } from '@/lib/utils';

// Demo categories & items
const DEMO_CATEGORIES = [
  { id: 'cat-1', name: 'Starters', sort_order: 1, is_active: true, items_count: 6 },
  { id: 'cat-2', name: 'Main Course', sort_order: 2, is_active: true, items_count: 8 },
  { id: 'cat-3', name: 'Breads', sort_order: 3, is_active: true, items_count: 5 },
  { id: 'cat-4', name: 'Beverages', sort_order: 4, is_active: true, items_count: 5 },
  { id: 'cat-5', name: 'Desserts', sort_order: 5, is_active: true, items_count: 4 },
  { id: 'cat-6', name: 'Chinese', sort_order: 6, is_active: true, items_count: 6 },
];

const DEMO_ITEMS = [
  { id: 'item-1', name: 'Paneer Tikka', category_id: 'cat-1', price: 249, cost_price: 95, food_type: 'veg', is_available: true, tax_rate: 5, variants: [{ id: 'v1', name: 'Half', price: 149 }, { id: 'v2', name: 'Full', price: 249 }], modifiers: [] },
  { id: 'item-2', name: 'Chicken 65', category_id: 'cat-1', price: 299, cost_price: 120, food_type: 'non_veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-3', name: 'Veg Spring Roll', category_id: 'cat-1', price: 179, cost_price: 55, food_type: 'veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-4', name: 'Fish Fingers', category_id: 'cat-1', price: 349, cost_price: 150, food_type: 'non_veg', is_available: false, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-5', name: 'Butter Chicken', category_id: 'cat-2', price: 349, cost_price: 130, food_type: 'non_veg', is_available: true, tax_rate: 5, variants: [{ id: 'v3', name: 'Half', price: 199 }, { id: 'v4', name: 'Full', price: 349 }], modifiers: [] },
  { id: 'item-6', name: 'Dal Makhani', category_id: 'cat-2', price: 249, cost_price: 60, food_type: 'veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-7', name: 'Paneer Butter Masala', category_id: 'cat-2', price: 279, cost_price: 85, food_type: 'veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-8', name: 'Chicken Biryani', category_id: 'cat-2', price: 329, cost_price: 140, food_type: 'non_veg', is_available: true, tax_rate: 5, variants: [{ id: 'v5', name: 'Half', price: 189 }, { id: 'v6', name: 'Full', price: 329 }], modifiers: [] },
  { id: 'item-9', name: 'Butter Naan', category_id: 'cat-3', price: 59, cost_price: 12, food_type: 'veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-10', name: 'Garlic Naan', category_id: 'cat-3', price: 79, cost_price: 16, food_type: 'veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-11', name: 'Gulab Jamun', category_id: 'cat-5', price: 99, cost_price: 25, food_type: 'veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-12', name: 'Masala Chai', category_id: 'cat-4', price: 49, cost_price: 10, food_type: 'veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-13', name: 'Veg Fried Rice', category_id: 'cat-6', price: 199, cost_price: 55, food_type: 'veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
  { id: 'item-14', name: 'Chilli Chicken', category_id: 'cat-6', price: 279, cost_price: 110, food_type: 'non_veg', is_available: true, tax_rate: 5, variants: [], modifiers: [] },
];

interface MenuItemForm {
  name: string;
  category_id: string;
  price: number;
  cost_price: number;
  food_type: string;
  is_available: boolean;
  tax_rate: number;
  tax_inclusive: boolean;
  kitchen_section: string;
  preparation_time: number;
  description: string;
  variants: { name: string; price: number }[];
  modifiers: { group_name: string; items: { name: string; price: number }[] }[];
}

const emptyItemForm: MenuItemForm = {
  name: '', category_id: '', price: 0, cost_price: 0,
  food_type: 'veg', is_available: true, tax_rate: 5,
  tax_inclusive: true, kitchen_section: 'main',
  preparation_time: 15, description: '',
  variants: [], modifiers: [],
};

export default function MenuPage() {
  const [activeTab, setActiveTab] = useState<'items' | 'categories'>('items');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [categories, setCategories] = useState(DEMO_CATEGORIES);
  const [items, setItems] = useState(DEMO_ITEMS);

  // Modals
  const [showItemModal, setShowItemModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState<MenuItemForm>(emptyItemForm);
  const [categoryForm, setCategoryForm] = useState({ name: '', is_active: true });

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = !searchQuery || item.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = filterCategory === 'all' || item.category_id === filterCategory;
      const matchesType = filterType === 'all' || item.food_type === filterType;
      return matchesSearch && matchesCat && matchesType;
    });
  }, [items, searchQuery, filterCategory, filterType]);

  // Open add/edit item modal
  const openItemModal = (itemId?: string) => {
    if (itemId) {
      const item = items.find((i) => i.id === itemId);
      if (item) {
        setItemForm({
          name: item.name,
          category_id: item.category_id,
          price: item.price,
          cost_price: item.cost_price,
          food_type: item.food_type,
          is_available: item.is_available,
          tax_rate: item.tax_rate,
          tax_inclusive: true,
          kitchen_section: 'main',
          preparation_time: 15,
          description: '',
          variants: item.variants.map((v) => ({ name: v.name, price: v.price })),
          modifiers: [],
        });
        setEditingItem(itemId);
      }
    } else {
      setItemForm(emptyItemForm);
      setEditingItem(null);
    }
    setShowItemModal(true);
  };

  const saveItem = () => {
    if (!itemForm.name || !itemForm.category_id || itemForm.price <= 0) {
      toast.error('Please fill in name, category & price');
      return;
    }
    if (editingItem) {
      setItems((prev) => prev.map((i) =>
        i.id === editingItem
          ? { ...i, name: itemForm.name, category_id: itemForm.category_id, price: itemForm.price, cost_price: itemForm.cost_price, food_type: itemForm.food_type, is_available: itemForm.is_available, tax_rate: itemForm.tax_rate, variants: itemForm.variants.map((v, idx) => ({ id: `v-${Date.now()}-${idx}`, ...v })) }
          : i
      ));
      toast.success('Item updated!');
    } else {
      const newItem = {
        id: `item-${Date.now()}`,
        name: itemForm.name,
        category_id: itemForm.category_id,
        price: itemForm.price,
        cost_price: itemForm.cost_price,
        food_type: itemForm.food_type,
        is_available: itemForm.is_available,
        tax_rate: itemForm.tax_rate,
        variants: itemForm.variants.map((v, idx) => ({ id: `v-${Date.now()}-${idx}`, ...v })),
        modifiers: [],
      };
      setItems((prev) => [...prev, newItem]);
      toast.success('Item added!');
    }
    setShowItemModal(false);
  };

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    toast.success('Item deleted');
  };

  const toggleAvailability = (id: string) => {
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, is_available: !i.is_available } : i));
  };

  const duplicateItem = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (item) {
      setItems((prev) => [...prev, { ...item, id: `item-${Date.now()}`, name: `${item.name} (Copy)` }]);
      toast.success('Item duplicated');
    }
  };

  // Category CRUD
  const openCategoryModal = (catId?: string) => {
    if (catId) {
      const cat = categories.find((c) => c.id === catId);
      if (cat) {
        setCategoryForm({ name: cat.name, is_active: cat.is_active });
        setEditingCategory(catId);
      }
    } else {
      setCategoryForm({ name: '', is_active: true });
      setEditingCategory(null);
    }
    setShowCategoryModal(true);
  };

  const saveCategory = () => {
    if (!categoryForm.name) {
      toast.error('Category name required');
      return;
    }
    if (editingCategory) {
      setCategories((prev) => prev.map((c) =>
        c.id === editingCategory ? { ...c, name: categoryForm.name, is_active: categoryForm.is_active } : c
      ));
      toast.success('Category updated!');
    } else {
      setCategories((prev) => [...prev, {
        id: `cat-${Date.now()}`,
        name: categoryForm.name,
        sort_order: prev.length + 1,
        is_active: categoryForm.is_active,
        items_count: 0,
      }]);
      toast.success('Category added!');
    }
    setShowCategoryModal(false);
  };

  const deleteCategory = (id: string) => {
    const hasItems = items.some((i) => i.category_id === id);
    if (hasItems) {
      toast.error('Cannot delete category with items. Move items first.');
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    toast.success('Category deleted');
  };

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Header */}
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <UtensilsCrossed size={20} className="text-primary-600" />
            Menu Management
          </h1>
          <button
            onClick={() => activeTab === 'items' ? openItemModal() : openCategoryModal()}
            className="btn-primary text-sm gap-1.5 py-2"
          >
            <Plus size={16} />
            Add {activeTab === 'items' ? 'Item' : 'Category'}
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto p-4 space-y-4">
        {/* Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('items')}
            className={cn('px-4 py-2 rounded-xl text-sm font-medium', activeTab === 'items' ? 'bg-primary-600 text-white' : 'bg-white text-surface-600 border border-surface-200')}
          >
            Menu Items ({items.length})
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={cn('px-4 py-2 rounded-xl text-sm font-medium', activeTab === 'categories' ? 'bg-primary-600 text-white' : 'bg-white text-surface-600 border border-surface-200')}
          >
            Categories ({categories.length})
          </button>
        </div>

        {/* ── Items Tab ── */}
        {activeTab === 'items' && (
          <>
            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              <div className="flex-1 min-w-[200px] relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search items..."
                  className="input pl-9 py-2 text-sm"
                />
              </div>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="input w-auto min-w-[140px] py-2 text-sm"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="input w-auto min-w-[100px] py-2 text-sm"
              >
                <option value="all">All Types</option>
                <option value="veg">🟢 Veg</option>
                <option value="non_veg">🔴 Non-Veg</option>
                <option value="egg">🟡 Egg</option>
              </select>
            </div>

            {/* Items List */}
            <div className="space-y-2">
              {filteredItems.map((item) => {
                const cat = categories.find((c) => c.id === item.category_id);
                const margin = item.cost_price > 0
                  ? Math.round(((item.price - item.cost_price) / item.price) * 100)
                  : null;

                return (
                  <div
                    key={item.id}
                    className={cn(
                      'bg-white rounded-xl border border-surface-100 p-4 flex items-center gap-4',
                      !item.is_available && 'opacity-60'
                    )}
                  >
                    {/* Drag handle + Food type */}
                    <div className="flex items-center gap-2 shrink-0">
                      <GripVertical size={16} className="text-surface-300 cursor-grab" />
                      <span className="text-lg">{getFoodTypeIcon(item.food_type)}</span>
                    </div>

                    {/* Item info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm truncate">{item.name}</p>
                        {!item.is_available && (
                          <span className="badge-danger text-[10px] py-0.5">Unavailable</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-surface-500">{cat?.name}</span>
                        {item.variants.length > 0 && (
                          <span className="text-xs text-primary-600">
                            {item.variants.length} variants
                          </span>
                        )}
                        {margin !== null && (
                          <span className={cn(
                            'text-xs font-medium',
                            margin >= 60 ? 'text-green-600' : margin >= 40 ? 'text-amber-600' : 'text-red-600'
                          )}>
                            {margin}% margin
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-primary-600">{formatCurrency(item.price)}</p>
                      {item.cost_price > 0 && (
                        <p className="text-[10px] text-surface-400">Cost: {formatCurrency(item.cost_price)}</p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => toggleAvailability(item.id)}
                        title={item.is_available ? 'Mark unavailable' : 'Mark available'}
                      >
                        {item.is_available ? (
                          <ToggleRight size={28} className="text-primary-600" />
                        ) : (
                          <ToggleLeft size={28} className="text-surface-300" />
                        )}
                      </button>
                      <button onClick={() => duplicateItem(item.id)} className="btn-ghost p-2" title="Duplicate">
                        <Copy size={14} />
                      </button>
                      <button onClick={() => openItemModal(item.id)} className="btn-ghost p-2" title="Edit">
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => deleteItem(item.id)} className="btn-ghost p-2 text-red-500" title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredItems.length === 0 && (
                <div className="text-center py-12 text-surface-400">
                  <UtensilsCrossed size={48} className="mx-auto mb-3 opacity-50" />
                  <p className="text-sm">No menu items found</p>
                  <button onClick={() => openItemModal()} className="btn-primary text-sm mt-3">Add First Item</button>
                </div>
              )}
            </div>
          </>
        )}

        {/* ── Categories Tab ── */}
        {activeTab === 'categories' && (
          <div className="space-y-2">
            {categories.map((cat, idx) => (
              <div
                key={cat.id}
                className="bg-white rounded-xl border border-surface-100 p-4 flex items-center gap-4"
              >
                <GripVertical size={16} className="text-surface-300 cursor-grab shrink-0" />
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center shrink-0">
                  <span className="font-bold text-primary-600 text-sm">{idx + 1}</span>
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">{cat.name}</p>
                  <p className="text-xs text-surface-500">
                    {items.filter((i) => i.category_id === cat.id).length} items
                  </p>
                </div>
                <button
                  onClick={() => {
                    setCategories((prev) => prev.map((c) => c.id === cat.id ? { ...c, is_active: !c.is_active } : c));
                  }}
                >
                  {cat.is_active ? (
                    <ToggleRight size={28} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={28} className="text-surface-300" />
                  )}
                </button>
                <button onClick={() => openCategoryModal(cat.id)} className="btn-ghost p-2">
                  <Edit3 size={14} />
                </button>
                <button onClick={() => deleteCategory(cat.id)} className="btn-ghost p-2 text-red-500">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Add/Edit Item Modal ── */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full sm:max-w-xl sm:rounded-2xl rounded-t-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100 shrink-0">
              <h2 className="font-bold text-lg">{editingItem ? 'Edit Item' : 'Add New Item'}</h2>
              <button onClick={() => setShowItemModal(false)} className="btn-ghost p-2">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Name */}
              <div>
                <label className="text-sm font-medium mb-1 block">Item Name <span className="text-danger">*</span></label>
                <input
                  type="text"
                  value={itemForm.name}
                  onChange={(e) => setItemForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Butter Chicken"
                  className="input"
                  autoFocus
                />
              </div>

              {/* Category */}
              <div>
                <label className="text-sm font-medium mb-1 block">Category <span className="text-danger">*</span></label>
                <select
                  value={itemForm.category_id}
                  onChange={(e) => setItemForm((p) => ({ ...p, category_id: e.target.value }))}
                  className="input"
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Food Type */}
              <div>
                <label className="text-sm font-medium mb-2 block">Food Type</label>
                <div className="flex gap-2">
                  {[
                    { value: 'veg', label: '🟢 Veg' },
                    { value: 'non_veg', label: '🔴 Non-Veg' },
                    { value: 'egg', label: '🟡 Egg' },
                    { value: 'vegan', label: '🌿 Vegan' },
                  ].map((type) => (
                    <button
                      key={type.value}
                      onClick={() => setItemForm((p) => ({ ...p, food_type: type.value }))}
                      className={cn(
                        'px-3 py-2 rounded-xl text-sm font-medium border-2 transition-all',
                        itemForm.food_type === type.value
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-surface-200'
                      )}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price & Cost */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Selling Price (₹) <span className="text-danger">*</span></label>
                  <input
                    type="number"
                    value={itemForm.price || ''}
                    onChange={(e) => setItemForm((p) => ({ ...p, price: Number(e.target.value) }))}
                    placeholder="0"
                    className="input"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Cost Price (₹)</label>
                  <input
                    type="number"
                    value={itemForm.cost_price || ''}
                    onChange={(e) => setItemForm((p) => ({ ...p, cost_price: Number(e.target.value) }))}
                    placeholder="0"
                    className="input"
                  />
                </div>
              </div>

              {/* Tax */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">GST Rate (%)</label>
                  <select
                    value={itemForm.tax_rate}
                    onChange={(e) => setItemForm((p) => ({ ...p, tax_rate: Number(e.target.value) }))}
                    className="input"
                  >
                    <option value={0}>0% (No Tax)</option>
                    <option value={5}>5% GST</option>
                    <option value={12}>12% GST</option>
                    <option value={18}>18% GST</option>
                    <option value={28}>28% GST</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Tax Type</label>
                  <div className="flex gap-2 mt-1">
                    <button
                      onClick={() => setItemForm((p) => ({ ...p, tax_inclusive: true }))}
                      className={cn('px-3 py-2 rounded-lg text-xs font-medium border-2', itemForm.tax_inclusive ? 'border-primary-500 bg-primary-50' : 'border-surface-200')}
                    >
                      Inclusive
                    </button>
                    <button
                      onClick={() => setItemForm((p) => ({ ...p, tax_inclusive: false }))}
                      className={cn('px-3 py-2 rounded-lg text-xs font-medium border-2', !itemForm.tax_inclusive ? 'border-primary-500 bg-primary-50' : 'border-surface-200')}
                    >
                      Exclusive
                    </button>
                  </div>
                </div>
              </div>

              {/* Kitchen Section & Prep Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Kitchen Section</label>
                  <select
                    value={itemForm.kitchen_section}
                    onChange={(e) => setItemForm((p) => ({ ...p, kitchen_section: e.target.value }))}
                    className="input"
                  >
                    <option value="main">Main Kitchen</option>
                    <option value="bar">Bar</option>
                    <option value="dessert">Dessert</option>
                    <option value="tandoor">Tandoor</option>
                    <option value="chinese">Chinese</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Prep Time (min)</label>
                  <input
                    type="number"
                    value={itemForm.preparation_time}
                    onChange={(e) => setItemForm((p) => ({ ...p, preparation_time: Number(e.target.value) }))}
                    className="input"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-sm font-medium mb-1 block">Description</label>
                <textarea
                  value={itemForm.description}
                  onChange={(e) => setItemForm((p) => ({ ...p, description: e.target.value }))}
                  className="input min-h-[60px] resize-none"
                  placeholder="Short description..."
                />
              </div>

              {/* Variants */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Variants (Half/Full/Size)</label>
                  <button
                    onClick={() => setItemForm((p) => ({
                      ...p,
                      variants: [...p.variants, { name: '', price: 0 }],
                    }))}
                    className="text-xs text-primary-600 flex items-center gap-1"
                  >
                    <Plus size={12} /> Add Variant
                  </button>
                </div>
                {itemForm.variants.map((v, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={v.name}
                      onChange={(e) => {
                        const updated = [...itemForm.variants];
                        updated[idx].name = e.target.value;
                        setItemForm((p) => ({ ...p, variants: updated }));
                      }}
                      placeholder="e.g. Half"
                      className="input flex-1 py-2 text-sm"
                    />
                    <input
                      type="number"
                      value={v.price || ''}
                      onChange={(e) => {
                        const updated = [...itemForm.variants];
                        updated[idx].price = Number(e.target.value);
                        setItemForm((p) => ({ ...p, variants: updated }));
                      }}
                      placeholder="Price"
                      className="input w-24 py-2 text-sm"
                    />
                    <button
                      onClick={() => {
                        setItemForm((p) => ({
                          ...p,
                          variants: p.variants.filter((_, i) => i !== idx),
                        }));
                      }}
                      className="btn-ghost p-2 text-red-500"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Availability */}
              <div className="flex items-center justify-between bg-surface-50 rounded-xl p-3">
                <span className="text-sm font-medium">Available on POS</span>
                <button onClick={() => setItemForm((p) => ({ ...p, is_available: !p.is_available }))}>
                  {itemForm.is_available ? (
                    <ToggleRight size={32} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={32} className="text-surface-300" />
                  )}
                </button>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-surface-100 shrink-0">
              <button onClick={saveItem} className="btn-primary w-full py-3 text-sm font-semibold gap-2">
                <Save size={16} />
                {editingItem ? 'Update Item' : 'Add Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Category Modal ── */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100">
              <h2 className="font-bold text-lg">{editingCategory ? 'Edit Category' : 'Add Category'}</h2>
              <button onClick={() => setShowCategoryModal(false)} className="btn-ghost p-2">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Category Name</label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Starters"
                  className="input"
                  autoFocus
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Active</span>
                <button onClick={() => setCategoryForm((p) => ({ ...p, is_active: !p.is_active }))}>
                  {categoryForm.is_active ? (
                    <ToggleRight size={32} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={32} className="text-surface-300" />
                  )}
                </button>
              </div>
              <button onClick={saveCategory} className="btn-primary w-full py-3 text-sm font-semibold">
                {editingCategory ? 'Update Category' : 'Add Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
