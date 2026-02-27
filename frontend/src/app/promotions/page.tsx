'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Zap, Plus, Edit3, Trash2, X, Save, Clock,
  Tag, Percent, Gift, Calendar, ToggleLeft, ToggleRight,
  Package, TrendingUp, Timer, Sun, Moon, Star,
} from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';

// Demo Data
const DEMO_PROMOS = [
  { id: 'p1', name: 'Weekend Special', type: 'percentage', value: 15, min_order: 500, code: 'WEEKEND15', active: true, start: '2025-01-01', end: '2025-03-31', usage_limit: 100, used: 34, applicable: 'all' },
  { id: 'p2', name: 'Flat ₹100 Off', type: 'flat', value: 100, min_order: 400, code: 'FLAT100', active: true, start: '2025-01-15', end: '2025-02-28', usage_limit: 50, used: 12, applicable: 'delivery' },
  { id: 'p3', name: 'New User Welcome', type: 'percentage', value: 20, min_order: 300, code: 'WELCOME20', active: false, start: '2025-01-01', end: '2025-12-31', usage_limit: null, used: 89, applicable: 'all' },
];

const DEMO_HAPPY_HOURS = [
  { id: 'h1', name: 'Lunch Special', start_time: '12:00', end_time: '15:00', days: ['mon', 'tue', 'wed', 'thu', 'fri'], discount: 10, active: true, apply_to: 'Main Course' },
  { id: 'h2', name: 'Evening Chai', start_time: '16:00', end_time: '18:00', days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], discount: 20, active: true, apply_to: 'Beverages' },
  { id: 'h3', name: 'Late Night', start_time: '22:00', end_time: '23:59', days: ['fri', 'sat'], discount: 15, active: false, apply_to: 'Starters' },
];

const DEMO_COMBOS = [
  { id: 'c1', name: 'Thali Combo', items: ['Dal Makhani', 'Butter Naan ×2', 'Rice', 'Raita'], original_price: 450, combo_price: 349, active: true, image: null },
  { id: 'c2', name: 'Biryani Meal', items: ['Chicken Biryani', 'Raita', 'Cold Drink'], original_price: 480, combo_price: 399, active: true, image: null },
  { id: 'c3', name: 'Family Pack', items: ['Butter Chicken', 'Dal Makhani', 'Naan ×4', 'Rice', 'Gulab Jamun ×2'], original_price: 950, combo_price: 749, active: true, image: null },
];

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export default function PromotionsPage() {
  const [activeTab, setActiveTab] = useState<'promos' | 'happy_hour' | 'combos' | 'scheduled'>('promos');
  const [promos, setPromos] = useState(DEMO_PROMOS);
  const [happyHours, setHappyHours] = useState(DEMO_HAPPY_HOURS);
  const [combos, setCombos] = useState(DEMO_COMBOS);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [showHappyModal, setShowHappyModal] = useState(false);
  const [showComboModal, setShowComboModal] = useState(false);

  // Promo Form
  const [promoForm, setPromoForm] = useState({
    name: '', type: 'percentage' as 'percentage' | 'flat', value: 0,
    min_order: 0, code: '', start: '', end: '',
    usage_limit: null as number | null, applicable: 'all',
  });

  // Happy Hour Form
  const [happyForm, setHappyForm] = useState({
    name: '', start_time: '12:00', end_time: '15:00',
    days: ['mon', 'tue', 'wed', 'thu', 'fri'] as string[],
    discount: 10, apply_to: 'all',
  });

  // Combo Form
  const [comboForm, setComboForm] = useState({
    name: '', items: [''], original_price: 0, combo_price: 0,
  });

  const savePromo = () => {
    if (!promoForm.name || !promoForm.code || promoForm.value <= 0) {
      toast.error('Fill in name, code and discount value');
      return;
    }
    setPromos((prev) => [...prev, {
      id: `p-${Date.now()}`, ...promoForm,
      active: true, used: 0,
    }]);
    setShowPromoModal(false);
    toast.success('Promotion created!');
  };

  const saveHappyHour = () => {
    if (!happyForm.name || happyForm.days.length === 0) {
      toast.error('Fill in name and select days');
      return;
    }
    setHappyHours((prev) => [...prev, {
      id: `h-${Date.now()}`, ...happyForm, active: true,
    }]);
    setShowHappyModal(false);
    toast.success('Happy hour rule created!');
  };

  const saveCombo = () => {
    if (!comboForm.name || comboForm.combo_price <= 0) {
      toast.error('Fill in name and combo price');
      return;
    }
    setCombos((prev) => [...prev, {
      id: `c-${Date.now()}`,
      name: comboForm.name,
      items: comboForm.items.filter(Boolean),
      original_price: comboForm.original_price,
      combo_price: comboForm.combo_price,
      active: true,
      image: null,
    }]);
    setShowComboModal(false);
    toast.success('Combo created!');
  };

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <Zap size={20} className="text-primary-600" />
            Promotions & Pricing
          </h1>
          <button
            onClick={() => {
              if (activeTab === 'promos') setShowPromoModal(true);
              else if (activeTab === 'happy_hour') setShowHappyModal(true);
              else if (activeTab === 'combos') setShowComboModal(true);
            }}
            className="btn-primary text-sm gap-1.5 py-2"
          >
            <Plus size={16} />
            Add
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto p-4 space-y-4">
        {/* Tabs */}
        <div className="flex overflow-x-auto gap-2 scrollbar-hide">
          {[
            { key: 'promos' as const, label: 'Promotions', icon: Tag, count: promos.length },
            { key: 'happy_hour' as const, label: 'Happy Hour', icon: Timer, count: happyHours.length },
            { key: 'combos' as const, label: 'Combos', icon: Package, count: combos.length },
            { key: 'scheduled' as const, label: 'Scheduled Prices', icon: Calendar, count: 0 },
          ].map(({ key, label, icon: Icon, count }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={cn(
                'px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 whitespace-nowrap',
                activeTab === key ? 'bg-primary-600 text-white' : 'bg-white text-surface-600 border border-surface-200'
              )}
            >
              <Icon size={14} />
              {label} ({count})
            </button>
          ))}
        </div>

        {/* ── Promotions Tab ── */}
        {activeTab === 'promos' && (
          <div className="space-y-3">
            {promos.map((promo) => (
              <div key={promo.id} className={cn('bg-white rounded-xl border border-surface-100 p-4', !promo.active && 'opacity-60')}>
                <div className="flex items-start gap-3">
                  <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center shrink-0', promo.type === 'percentage' ? 'bg-purple-100' : 'bg-green-100')}>
                    {promo.type === 'percentage' ? <Percent size={20} className="text-purple-600" /> : <Tag size={20} className="text-green-600" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{promo.name}</p>
                      <span className="font-mono text-xs bg-surface-100 px-2 py-0.5 rounded">{promo.code}</span>
                    </div>
                    <p className="text-xs text-surface-500 mt-0.5">
                      {promo.type === 'percentage' ? `${promo.value}% off` : `₹${promo.value} off`}
                      {promo.min_order > 0 && ` • Min order ₹${promo.min_order}`}
                      {' • '}{promo.applicable === 'all' ? 'All orders' : promo.applicable}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-[10px] text-surface-400">
                      <span>{promo.start} to {promo.end}</span>
                      <span>Used: {promo.used}{promo.usage_limit ? `/${promo.usage_limit}` : ''}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => setPromos((prev) => prev.map((p) => p.id === promo.id ? { ...p, active: !p.active } : p))}>
                      {promo.active ? <ToggleRight size={28} className="text-primary-600" /> : <ToggleLeft size={28} className="text-surface-300" />}
                    </button>
                    <button onClick={() => setPromos((prev) => prev.filter((p) => p.id !== promo.id))} className="btn-ghost p-2 text-red-500"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
            {promos.length === 0 && (
              <div className="text-center py-12 text-surface-400">
                <Tag size={48} className="mx-auto mb-3 opacity-50" />
                <p className="text-sm">No promotions yet</p>
              </div>
            )}
          </div>
        )}

        {/* ── Happy Hour Tab ── */}
        {activeTab === 'happy_hour' && (
          <div className="space-y-3">
            {happyHours.map((hh) => (
              <div key={hh.id} className={cn('bg-white rounded-xl border border-surface-100 p-4', !hh.active && 'opacity-60')}>
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center shrink-0">
                    <Sun size={20} className="text-amber-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{hh.name}</p>
                    <p className="text-xs text-surface-500 mt-0.5">
                      {hh.discount}% off on {hh.apply_to} • {hh.start_time} — {hh.end_time}
                    </p>
                    <div className="flex gap-1 mt-2">
                      {DAYS.map((d) => (
                        <span
                          key={d}
                          className={cn(
                            'text-[10px] w-7 h-7 rounded-full flex items-center justify-center font-medium uppercase',
                            hh.days.includes(d) ? 'bg-amber-100 text-amber-700' : 'bg-surface-100 text-surface-400'
                          )}
                        >
                          {d.charAt(0)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => setHappyHours((prev) => prev.map((h) => h.id === hh.id ? { ...h, active: !h.active } : h))}>
                      {hh.active ? <ToggleRight size={28} className="text-primary-600" /> : <ToggleLeft size={28} className="text-surface-300" />}
                    </button>
                    <button onClick={() => setHappyHours((prev) => prev.filter((h) => h.id !== hh.id))} className="btn-ghost p-2 text-red-500"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Combos Tab ── */}
        {activeTab === 'combos' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {combos.map((combo) => {
              const savings = combo.original_price - combo.combo_price;
              const savingsPct = Math.round((savings / combo.original_price) * 100);
              return (
                <div key={combo.id} className={cn('bg-white rounded-xl border border-surface-100 p-4', !combo.active && 'opacity-60')}>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold text-sm">{combo.name}</p>
                      <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                        Save {savingsPct}%
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => setCombos((prev) => prev.map((c) => c.id === combo.id ? { ...c, active: !c.active } : c))}>
                        {combo.active ? <ToggleRight size={24} className="text-primary-600" /> : <ToggleLeft size={24} className="text-surface-300" />}
                      </button>
                      <button onClick={() => setCombos((prev) => prev.filter((c) => c.id !== combo.id))} className="p-1 text-red-400"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="space-y-1 mb-3">
                    {combo.items.map((item, idx) => (
                      <p key={idx} className="text-xs text-surface-600 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-400 shrink-0" />
                        {item}
                      </p>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-primary-600">{formatCurrency(combo.combo_price)}</span>
                    <span className="text-sm text-surface-400 line-through">{formatCurrency(combo.original_price)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Scheduled Prices Tab ── */}
        {activeTab === 'scheduled' && (
          <div className="bg-white rounded-xl border border-surface-100 p-6 text-center">
            <Calendar size={48} className="mx-auto text-surface-300 mb-3" />
            <h3 className="font-semibold text-sm">Scheduled Price Changes</h3>
            <p className="text-xs text-surface-500 mt-1">
              Schedule future price changes for menu items. Prices will automatically update at the scheduled time.
            </p>
            <button onClick={() => toast('Feature coming soon!')} className="btn-primary text-sm mt-4">
              <Plus size={14} className="mr-1" /> Schedule Price Change
            </button>
          </div>
        )}
      </div>

      {/* ── Promo Modal ── */}
      {showPromoModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100 shrink-0">
              <h2 className="font-bold text-lg">Create Promotion</h2>
              <button onClick={() => setShowPromoModal(false)} className="btn-ghost p-2"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Promotion Name</label>
                <input type="text" value={promoForm.name} onChange={(e) => setPromoForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g. Weekend Special" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Promo Code</label>
                <input type="text" value={promoForm.code} onChange={(e) => setPromoForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} className="input font-mono uppercase" placeholder="WEEKEND15" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Discount Type</label>
                  <select value={promoForm.type} onChange={(e) => setPromoForm((p) => ({ ...p, type: e.target.value as any }))} className="input">
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Value</label>
                  <input type="number" value={promoForm.value || ''} onChange={(e) => setPromoForm((p) => ({ ...p, value: Number(e.target.value) }))} className="input" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Min Order (₹)</label>
                  <input type="number" value={promoForm.min_order || ''} onChange={(e) => setPromoForm((p) => ({ ...p, min_order: Number(e.target.value) }))} className="input" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Usage Limit</label>
                  <input type="number" value={promoForm.usage_limit || ''} onChange={(e) => setPromoForm((p) => ({ ...p, usage_limit: Number(e.target.value) || null }))} className="input" placeholder="Unlimited" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Start Date</label>
                  <input type="date" value={promoForm.start} onChange={(e) => setPromoForm((p) => ({ ...p, start: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">End Date</label>
                  <input type="date" value={promoForm.end} onChange={(e) => setPromoForm((p) => ({ ...p, end: e.target.value }))} className="input" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Applicable To</label>
                <select value={promoForm.applicable} onChange={(e) => setPromoForm((p) => ({ ...p, applicable: e.target.value }))} className="input">
                  <option value="all">All Orders</option>
                  <option value="dine_in">Dine-in Only</option>
                  <option value="delivery">Delivery Only</option>
                  <option value="takeaway">Takeaway Only</option>
                  <option value="online">Online Only</option>
                </select>
              </div>
            </div>
            <div className="px-5 py-4 border-t border-surface-100 shrink-0">
              <button onClick={savePromo} className="btn-primary w-full py-3 text-sm font-semibold"><Save size={16} className="mr-1.5" /> Create Promotion</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Happy Hour Modal ── */}
      {showHappyModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100 shrink-0">
              <h2 className="font-bold text-lg">Create Happy Hour Rule</h2>
              <button onClick={() => setShowHappyModal(false)} className="btn-ghost p-2"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Rule Name</label>
                <input type="text" value={happyForm.name} onChange={(e) => setHappyForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g. Lunch Special" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Start Time</label>
                  <input type="time" value={happyForm.start_time} onChange={(e) => setHappyForm((p) => ({ ...p, start_time: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">End Time</label>
                  <input type="time" value={happyForm.end_time} onChange={(e) => setHappyForm((p) => ({ ...p, end_time: e.target.value }))} className="input" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Active Days</label>
                <div className="flex gap-2">
                  {DAYS.map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        setHappyForm((p) => ({
                          ...p,
                          days: p.days.includes(d) ? p.days.filter((x) => x !== d) : [...p.days, d],
                        }));
                      }}
                      className={cn(
                        'w-10 h-10 rounded-full text-xs font-medium uppercase transition-all',
                        happyForm.days.includes(d) ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-500'
                      )}
                    >
                      {d.slice(0, 2)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Discount (%)</label>
                  <input type="number" value={happyForm.discount} onChange={(e) => setHappyForm((p) => ({ ...p, discount: Number(e.target.value) }))} className="input" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Apply To Category</label>
                  <select value={happyForm.apply_to} onChange={(e) => setHappyForm((p) => ({ ...p, apply_to: e.target.value }))} className="input">
                    <option value="all">All Items</option>
                    <option value="Starters">Starters</option>
                    <option value="Main Course">Main Course</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Desserts">Desserts</option>
                    <option value="Chinese">Chinese</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="px-5 py-4 border-t border-surface-100 shrink-0">
              <button onClick={saveHappyHour} className="btn-primary w-full py-3 text-sm font-semibold"><Save size={16} className="mr-1.5" /> Create Happy Hour</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Combo Modal ── */}
      {showComboModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100 shrink-0">
              <h2 className="font-bold text-lg">Create Combo</h2>
              <button onClick={() => setShowComboModal(false)} className="btn-ghost p-2"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Combo Name</label>
                <input type="text" value={comboForm.name} onChange={(e) => setComboForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="e.g. Thali Combo" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Items in Combo</label>
                  <button onClick={() => setComboForm((p) => ({ ...p, items: [...p.items, ''] }))} className="text-xs text-primary-600 flex items-center gap-1"><Plus size={12} /> Add Item</button>
                </div>
                {comboForm.items.map((item, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <input
                      type="text" value={item}
                      onChange={(e) => {
                        const updated = [...comboForm.items];
                        updated[idx] = e.target.value;
                        setComboForm((p) => ({ ...p, items: updated }));
                      }}
                      className="input flex-1 py-2 text-sm"
                      placeholder="Item name"
                    />
                    <button onClick={() => setComboForm((p) => ({ ...p, items: p.items.filter((_, i) => i !== idx) }))} className="btn-ghost p-2 text-red-500"><X size={14} /></button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Original Price (₹)</label>
                  <input type="number" value={comboForm.original_price || ''} onChange={(e) => setComboForm((p) => ({ ...p, original_price: Number(e.target.value) }))} className="input" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Combo Price (₹)</label>
                  <input type="number" value={comboForm.combo_price || ''} onChange={(e) => setComboForm((p) => ({ ...p, combo_price: Number(e.target.value) }))} className="input" />
                </div>
              </div>
              {comboForm.original_price > 0 && comboForm.combo_price > 0 && (
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <p className="text-sm text-green-700">
                    Customer saves <span className="font-bold">{formatCurrency(comboForm.original_price - comboForm.combo_price)}</span>
                    {' '}({Math.round(((comboForm.original_price - comboForm.combo_price) / comboForm.original_price) * 100)}% off)
                  </p>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t border-surface-100 shrink-0">
              <button onClick={saveCombo} className="btn-primary w-full py-3 text-sm font-semibold"><Save size={16} className="mr-1.5" /> Create Combo</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
