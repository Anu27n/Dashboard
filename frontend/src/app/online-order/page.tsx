'use client';

import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Globe, ShoppingBag, Search, Plus, Minus, ShoppingCart,
  X, MapPin, Phone, Clock, Star, ChevronRight, Send,
  ArrowLeft, User, CreditCard, Truck,
} from 'lucide-react';
import { cn, formatCurrency, getFoodTypeIcon } from '@/lib/utils';

// Reuse demo menu data
const ONLINE_MENU = [
  {
    category: 'Starters', items: [
      { id: 'o1', name: 'Paneer Tikka', price: 249, food_type: 'veg', desc: 'Cottage cheese marinated in spices, grilled in tandoor', prep_time: 20, rating: 4.5 },
      { id: 'o2', name: 'Chicken 65', price: 299, food_type: 'non_veg', desc: 'Deep-fried spicy chicken bites', prep_time: 15, rating: 4.7 },
      { id: 'o3', name: 'Veg Spring Roll', price: 179, food_type: 'veg', desc: 'Crispy rolls stuffed with vegetables', prep_time: 12, rating: 4.3 },
      { id: 'o4', name: 'Tandoori Mushroom', price: 219, food_type: 'veg', desc: 'Mushrooms in tandoori marinade, chargrilled', prep_time: 18, rating: 4.4 },
    ],
  },
  {
    category: 'Main Course', items: [
      { id: 'o5', name: 'Butter Chicken', price: 349, food_type: 'non_veg', desc: 'Tender chicken in rich tomato-butter gravy', prep_time: 25, rating: 4.8 },
      { id: 'o6', name: 'Dal Makhani', price: 249, food_type: 'veg', desc: 'Slow-cooked black lentils with cream', prep_time: 20, rating: 4.6 },
      { id: 'o7', name: 'Paneer Butter Masala', price: 279, food_type: 'veg', desc: 'Paneer cubes in buttery tomato sauce', prep_time: 18, rating: 4.5 },
      { id: 'o8', name: 'Chicken Biryani', price: 329, food_type: 'non_veg', desc: 'Fragrant basmati rice with spiced chicken', prep_time: 30, rating: 4.9 },
      { id: 'o9', name: 'Veg Biryani', price: 249, food_type: 'veg', desc: 'Mixed vegetable dum biryani with raita', prep_time: 25, rating: 4.4 },
    ],
  },
  {
    category: 'Breads', items: [
      { id: 'o10', name: 'Butter Naan', price: 59, food_type: 'veg', desc: 'Soft leavened bread from tandoor', prep_time: 8, rating: 4.5 },
      { id: 'o11', name: 'Garlic Naan', price: 79, food_type: 'veg', desc: 'Naan topped with garlic & butter', prep_time: 8, rating: 4.7 },
      { id: 'o12', name: 'Cheese Naan', price: 99, food_type: 'veg', desc: 'Naan stuffed with melted cheese', prep_time: 10, rating: 4.6 },
    ],
  },
  {
    category: 'Beverages', items: [
      { id: 'o13', name: 'Masala Chai', price: 49, food_type: 'veg', desc: 'Spiced Indian tea', prep_time: 5, rating: 4.3 },
      { id: 'o14', name: 'Mango Lassi', price: 109, food_type: 'veg', desc: 'Thick mango yogurt smoothie', prep_time: 5, rating: 4.8 },
      { id: 'o15', name: 'Cold Coffee', price: 129, food_type: 'veg', desc: 'Iced coffee with cream', prep_time: 5, rating: 4.5 },
    ],
  },
  {
    category: 'Desserts', items: [
      { id: 'o16', name: 'Gulab Jamun', price: 99, food_type: 'veg', desc: 'Deep-fried milk solids in sugar syrup', prep_time: 5, rating: 4.6 },
      { id: 'o17', name: 'Rasmalai', price: 129, food_type: 'veg', desc: 'Cottage cheese patties in saffron milk', prep_time: 5, rating: 4.7 },
    ],
  },
];

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  food_type: string;
}

type Step = 'menu' | 'cart' | 'details' | 'confirm';

export default function OnlineOrderingPage() {
  const [step, setStep] = useState<Step>('menu');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(ONLINE_MENU[0].category);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<'delivery' | 'pickup'>('delivery');
  const [customerForm, setCustomerForm] = useState({
    name: '', phone: '', email: '', otp: '',
    address: '', landmark: '', pincode: '', instructions: '',
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  // Cart helpers
  const addToCart = (item: { id: string; name: string; price: number; food_type: string }) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    toast.success(`${item.name} added`, { duration: 600, icon: '✓' });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((c) => c.id === id ? { ...c, quantity: c.quantity + delta } : c)
        .filter((c) => c.quantity > 0);
    });
  };

  const cartTotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);
  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);
  const deliveryFee = orderType === 'delivery' ? 40 : 0;
  const gst = Math.round(cartTotal * 0.05);
  const grandTotal = cartTotal + deliveryFee + gst;

  const filteredMenu = useMemo(() => {
    if (!searchQuery) return ONLINE_MENU;
    const q = searchQuery.toLowerCase();
    return ONLINE_MENU.map((cat) => ({
      ...cat,
      items: cat.items.filter((item) =>
        item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [searchQuery]);

  const sendOtp = () => {
    if (!customerForm.phone || customerForm.phone.length < 10) {
      toast.error('Enter valid phone number');
      return;
    }
    setOtpSent(true);
    toast.success('OTP sent to ' + customerForm.phone);
  };

  const verifyOtp = () => {
    if (customerForm.otp === '1234' || customerForm.otp.length === 4) {
      setOtpVerified(true);
      toast.success('Phone verified!');
    } else {
      toast.error('Invalid OTP');
    }
  };

  const placeOrder = () => {
    toast.success('Order placed successfully! 🎉', { duration: 3000 });
    setStep('confirm');
  };

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Restaurant Header */}
      <header className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
              <Globe size={28} />
            </div>
            <div>
              <h1 className="text-xl font-bold">Anubhav&apos;s Restaurant</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-white/80">
                <span className="flex items-center gap-1"><Star size={12} className="text-amber-300" /> 4.5</span>
                <span className="flex items-center gap-1"><Clock size={12} /> 30-45 min</span>
                <span className="flex items-center gap-1"><MapPin size={12} /> 2.5 km</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Order Type Toggle */}
      <div className="bg-white border-b border-surface-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          {step !== 'menu' && step !== 'confirm' && (
            <button onClick={() => setStep(step === 'details' ? 'cart' : 'menu')} className="btn-ghost p-2 -ml-2">
              <ArrowLeft size={18} />
            </button>
          )}
          <div className="flex-1 flex gap-2">
            <button
              onClick={() => setOrderType('delivery')}
              className={cn(
                'flex-1 py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border-2 transition-all',
                orderType === 'delivery'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-surface-200 text-surface-600'
              )}
            >
              <Truck size={16} /> Delivery
            </button>
            <button
              onClick={() => setOrderType('pickup')}
              className={cn(
                'flex-1 py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border-2 transition-all',
                orderType === 'pickup'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-surface-200 text-surface-600'
              )}
            >
              <MapPin size={16} /> Self Pickup
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        {/* ── Step: Menu ── */}
        {step === 'menu' && (
          <div className="p-4 space-y-4 pb-28">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes..."
                className="input pl-10 py-3 text-sm"
              />
            </div>

            {/* Category Pills */}
            <div className="flex overflow-x-auto gap-2 scrollbar-hide pb-1">
              {ONLINE_MENU.map((cat) => (
                <button
                  key={cat.category}
                  onClick={() => {
                    setActiveCategory(cat.category);
                    document.getElementById(`cat-${cat.category}`)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={cn(
                    'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all',
                    activeCategory === cat.category
                      ? 'bg-primary-600 text-white'
                      : 'bg-white border border-surface-200 text-surface-600'
                  )}
                >
                  {cat.category}
                </button>
              ))}
            </div>

            {/* Menu Items */}
            {filteredMenu.map((cat) => (
              <div key={cat.category} id={`cat-${cat.category}`}>
                <h2 className="font-bold text-base mb-3 text-surface-800">{cat.category}</h2>
                <div className="space-y-3">
                  {cat.items.map((item) => {
                    const inCart = cart.find((c) => c.id === item.id);
                    return (
                      <div key={item.id} className="bg-white rounded-xl border border-surface-100 p-4 flex gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span>{getFoodTypeIcon(item.food_type)}</span>
                            <h3 className="font-semibold text-sm">{item.name}</h3>
                          </div>
                          <p className="text-xs text-surface-500 mt-1 line-clamp-2">{item.desc}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="font-bold text-primary-600">{formatCurrency(item.price)}</span>
                            <span className="text-[10px] text-surface-400 flex items-center gap-0.5">
                              <Clock size={10} /> {item.prep_time} min
                            </span>
                            <span className="text-[10px] text-amber-600 flex items-center gap-0.5">
                              <Star size={10} /> {item.rating}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-center justify-end shrink-0">
                          {inCart ? (
                            <div className="flex items-center gap-0 bg-primary-50 rounded-xl border border-primary-200">
                              <button
                                onClick={() => updateQty(item.id, -1)}
                                className="w-8 h-8 flex items-center justify-center text-primary-700"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-6 text-center text-sm font-bold text-primary-700">{inCart.quantity}</span>
                              <button
                                onClick={() => updateQty(item.id, 1)}
                                className="w-8 h-8 flex items-center justify-center text-primary-700"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => addToCart({ id: item.id, name: item.name, price: item.price, food_type: item.food_type })}
                              className="px-4 py-2 bg-white border-2 border-primary-500 text-primary-600 rounded-xl text-sm font-semibold hover:bg-primary-50 transition-all"
                            >
                              ADD
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Step: Cart ── */}
        {step === 'cart' && (
          <div className="p-4 space-y-4 pb-28">
            <h2 className="font-bold text-base">Your Order ({cartCount} items)</h2>
            <div className="bg-white rounded-xl border border-surface-100 divide-y divide-surface-50">
              {cart.map((item) => (
                <div key={item.id} className="p-4 flex items-center gap-3">
                  <span>{getFoodTypeIcon(item.food_type)}</span>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-surface-500">{formatCurrency(item.price)} each</p>
                  </div>
                  <div className="flex items-center gap-0 bg-surface-100 rounded-lg">
                    <button onClick={() => updateQty(item.id, -1)} className="w-8 h-8 flex items-center justify-center">
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                    <button onClick={() => updateQty(item.id, 1)} className="w-8 h-8 flex items-center justify-center">
                      <Plus size={14} />
                    </button>
                  </div>
                  <p className="font-semibold text-sm w-16 text-right">{formatCurrency(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>

            {/* Bill Summary */}
            <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-2">
              <h3 className="font-semibold text-sm mb-2">Bill Summary</h3>
              <div className="flex justify-between text-sm"><span>Item Total</span><span>{formatCurrency(cartTotal)}</span></div>
              {deliveryFee > 0 && <div className="flex justify-between text-sm"><span>Delivery Fee</span><span>{formatCurrency(deliveryFee)}</span></div>}
              <div className="flex justify-between text-sm"><span>GST (5%)</span><span>{formatCurrency(gst)}</span></div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-surface-100">
                <span>Grand Total</span><span className="text-primary-600">{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            <textarea
              placeholder="Any special instructions? (e.g. less spicy, no onion)"
              className="input min-h-[60px] resize-none text-sm"
              value={customerForm.instructions}
              onChange={(e) => setCustomerForm((p) => ({ ...p, instructions: e.target.value }))}
            />
          </div>
        )}

        {/* ── Step: Customer Details ── */}
        {step === 'details' && (
          <div className="p-4 space-y-4 pb-28">
            <h2 className="font-bold text-base">Contact & {orderType === 'delivery' ? 'Delivery' : 'Pickup'} Details</h2>

            <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Full Name <span className="text-danger">*</span></label>
                <input
                  type="text" value={customerForm.name}
                  onChange={(e) => setCustomerForm((p) => ({ ...p, name: e.target.value }))}
                  className="input" placeholder="Your name"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Phone Number <span className="text-danger">*</span></label>
                <div className="flex gap-2">
                  <input
                    type="tel" value={customerForm.phone}
                    onChange={(e) => setCustomerForm((p) => ({ ...p, phone: e.target.value }))}
                    className="input flex-1" placeholder="9876543210"
                    maxLength={10}
                  />
                  {!otpVerified && (
                    <button onClick={sendOtp} className="btn-primary text-sm shrink-0">
                      {otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  )}
                  {otpVerified && (
                    <span className="flex items-center text-green-600 text-sm font-medium">✓ Verified</span>
                  )}
                </div>
              </div>

              {otpSent && !otpVerified && (
                <div>
                  <label className="text-sm font-medium mb-1 block">Enter OTP</label>
                  <div className="flex gap-2">
                    <input
                      type="text" value={customerForm.otp}
                      onChange={(e) => setCustomerForm((p) => ({ ...p, otp: e.target.value }))}
                      className="input flex-1 text-center tracking-[0.5em] font-mono"
                      placeholder="● ● ● ●" maxLength={4}
                    />
                    <button onClick={verifyOtp} className="btn-primary text-sm">Verify</button>
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm font-medium mb-1 block">Email (for receipt)</label>
                <input
                  type="email" value={customerForm.email}
                  onChange={(e) => setCustomerForm((p) => ({ ...p, email: e.target.value }))}
                  className="input" placeholder="email@example.com"
                />
              </div>
            </div>

            {orderType === 'delivery' && (
              <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-4">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <MapPin size={16} /> Delivery Address
                </h3>
                <div>
                  <label className="text-sm font-medium mb-1 block">Address <span className="text-danger">*</span></label>
                  <textarea
                    value={customerForm.address}
                    onChange={(e) => setCustomerForm((p) => ({ ...p, address: e.target.value }))}
                    className="input min-h-[60px] resize-none"
                    placeholder="Full address with building/flat number"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Landmark</label>
                    <input
                      type="text" value={customerForm.landmark}
                      onChange={(e) => setCustomerForm((p) => ({ ...p, landmark: e.target.value }))}
                      className="input" placeholder="Near..."
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Pincode</label>
                    <input
                      type="text" value={customerForm.pincode}
                      onChange={(e) => setCustomerForm((p) => ({ ...p, pincode: e.target.value }))}
                      className="input" placeholder="400001" maxLength={6}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Step: Order Confirmed ── */}
        {step === 'confirm' && (
          <div className="p-6 text-center space-y-4 pb-28">
            <div className="w-24 h-24 mx-auto bg-green-100 rounded-full flex items-center justify-center">
              <ShoppingBag size={40} className="text-green-600" />
            </div>
            <h2 className="text-xl font-bold text-green-700">Order Placed!</h2>
            <p className="text-sm text-surface-500">
              Your order has been received. We&apos;ll send updates to your phone.
            </p>
            <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-2">
              <p className="text-xs text-surface-400">Order ID</p>
              <p className="font-mono font-bold text-lg">ORD-{Date.now().toString(36).toUpperCase()}</p>
              <p className="text-sm text-surface-600">
                Estimated {orderType === 'delivery' ? 'delivery' : 'pickup'}: <span className="font-medium">30-45 minutes</span>
              </p>
            </div>
            <div className="bg-surface-50 rounded-xl p-4 text-left space-y-1.5 text-sm">
              {cart.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span>{item.name} × {item.quantity}</span>
                  <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-surface-200 flex justify-between font-bold">
                <span>Total</span>
                <span className="text-primary-600">{formatCurrency(grandTotal)}</span>
              </div>
            </div>
            <button
              onClick={() => { setCart([]); setStep('menu'); setCustomerForm({ name: '', phone: '', email: '', otp: '', address: '', landmark: '', pincode: '', instructions: '' }); setOtpSent(false); setOtpVerified(false); }}
              className="btn-primary w-full"
            >
              Order More
            </button>
          </div>
        )}
      </div>

      {/* Floating Cart Bar */}
      {cartCount > 0 && step !== 'confirm' && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-surface-200 safe-area-bottom z-30">
          <div className="max-w-4xl mx-auto px-4 py-3">
            <button
              onClick={() => {
                if (step === 'menu') setStep('cart');
                else if (step === 'cart') setStep('details');
                else if (step === 'details') {
                  if (!customerForm.name || !customerForm.phone) {
                    toast.error('Name and phone are required');
                    return;
                  }
                  if (orderType === 'delivery' && !customerForm.address) {
                    toast.error('Delivery address is required');
                    return;
                  }
                  placeOrder();
                }
              }}
              className="btn-primary w-full py-3.5 text-base font-semibold flex items-center justify-between"
            >
              <span className="flex items-center gap-2">
                <ShoppingCart size={18} />
                {step === 'menu' ? `${cartCount} Items` : step === 'cart' ? 'Proceed' : 'Place Order'}
              </span>
              <span className="flex items-center gap-1">
                {formatCurrency(grandTotal)}
                <ChevronRight size={18} />
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
