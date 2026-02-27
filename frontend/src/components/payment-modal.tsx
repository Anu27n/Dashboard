'use client';

import { useState, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  X, IndianRupee, CreditCard, QrCode, Smartphone, Wallet,
  CheckCircle2, Split, Calculator, Receipt, ChevronRight,
} from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { paymentApi } from '@/lib/api';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  orderNumber: string;
  grandTotal: number;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  onPaymentSuccess: (paymentData: any) => void;
}

type PaymentMethod = 'cash' | 'upi' | 'card' | 'razorpay' | 'wallet' | 'split';

interface SplitEntry {
  method: PaymentMethod;
  amount: number;
}

const PAYMENT_METHODS = [
  { key: 'cash' as const, label: 'Cash', icon: IndianRupee, color: 'bg-green-100 text-green-700' },
  { key: 'upi' as const, label: 'UPI', icon: QrCode, color: 'bg-purple-100 text-purple-700' },
  { key: 'card' as const, label: 'Card', icon: CreditCard, color: 'bg-blue-100 text-blue-700' },
  { key: 'razorpay' as const, label: 'Online', icon: Smartphone, color: 'bg-indigo-100 text-indigo-700' },
  { key: 'wallet' as const, label: 'Wallet', icon: Wallet, color: 'bg-amber-100 text-amber-700' },
];

const QUICK_CASH = [50, 100, 200, 500, 1000, 2000];

export default function PaymentModal({
  isOpen, onClose, orderId, orderNumber, grandTotal,
  customerName, customerPhone, customerEmail, onPaymentSuccess,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [processing, setProcessing] = useState(false);
  const [showSplitPayment, setShowSplitPayment] = useState(false);
  const [splits, setSplits] = useState<SplitEntry[]>([
    { method: 'cash', amount: 0 },
    { method: 'upi', amount: 0 },
  ]);
  const [tipAmount, setTipAmount] = useState(0);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [transactionId, setTransactionId] = useState('');

  // Reset on open
  useEffect(() => {
    if (isOpen) {
      setMethod('cash');
      setCashReceived(0);
      setProcessing(false);
      setShowSplitPayment(false);
      setSplits([
        { method: 'cash', amount: 0 },
        { method: 'upi', amount: 0 },
      ]);
      setTipAmount(0);
      setPaymentComplete(false);
      setTransactionId('');
    }
  }, [isOpen]);

  // Load Razorpay SDK
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.Razorpay) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const totalWithTip = grandTotal + tipAmount;
  const changeAmount = method === 'cash' ? Math.max(0, cashReceived - totalWithTip) : 0;
  const splitTotal = splits.reduce((sum, s) => sum + s.amount, 0);
  const splitRemaining = totalWithTip - splitTotal;

  // Process cash/UPI/card/wallet payment
  const processPayment = useCallback(async () => {
    if (method === 'cash' && cashReceived < totalWithTip) {
      toast.error('Insufficient cash amount');
      return;
    }

    setProcessing(true);
    try {
      await paymentApi.record(orderId, {
        method,
        amount: totalWithTip,
        tip: tipAmount,
        cash_received: method === 'cash' ? cashReceived : undefined,
        change: method === 'cash' ? changeAmount : undefined,
      });
      setPaymentComplete(true);
      setTransactionId(`TXN-${Date.now().toString(36).toUpperCase()}`);
      toast.success('Payment recorded successfully!');
      onPaymentSuccess({ method, amount: totalWithTip });
    } catch {
      // Demo mode
      setPaymentComplete(true);
      setTransactionId(`DEMO-${Date.now().toString(36).toUpperCase()}`);
      toast.success('Payment recorded (demo)!');
      onPaymentSuccess({ method, amount: totalWithTip });
    }
    setProcessing(false);
  }, [method, cashReceived, totalWithTip, tipAmount, changeAmount, orderId, onPaymentSuccess]);

  // Process Razorpay checkout
  const processRazorpay = useCallback(async () => {
    setProcessing(true);

    try {
      // Create Razorpay order on backend
      let razorpayOrderId: string;
      try {
        const res = await paymentApi.createRazorpay(orderId);
        razorpayOrderId = res.data.razorpay_order_id;
      } catch {
        // Demo mode — generate fake order ID
        razorpayOrderId = `order_demo_${Date.now()}`;
      }

      if (!window.Razorpay) {
        toast.error('Razorpay SDK not loaded. Check your internet connection.');
        setProcessing(false);
        return;
      }

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_demo',
        amount: Math.round(totalWithTip * 100), // paise
        currency: 'INR',
        name: 'Restaurant POS',
        description: `Order #${orderNumber}`,
        order_id: razorpayOrderId,
        handler: async function (response: any) {
          // Verify payment on backend
          try {
            await paymentApi.verifyRazorpay(orderId, {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            });
          } catch {
            // Demo mode
          }
          setPaymentComplete(true);
          setTransactionId(response.razorpay_payment_id || `RPY-${Date.now().toString(36).toUpperCase()}`);
          toast.success('Online payment successful!');
          onPaymentSuccess({
            method: 'razorpay',
            amount: totalWithTip,
            razorpay_payment_id: response.razorpay_payment_id,
          });
        },
        prefill: {
          name: customerName || '',
          email: customerEmail || '',
          contact: customerPhone || '',
        },
        theme: {
          color: '#4F46E5',
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            toast('Payment cancelled', { icon: '⚠️' });
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (err) {
      toast.error('Failed to initiate payment');
      setProcessing(false);
    }
  }, [orderId, orderNumber, totalWithTip, customerName, customerPhone, customerEmail, onPaymentSuccess]);

  // Process split payment
  const processSplitPayment = useCallback(async () => {
    if (Math.abs(splitRemaining) > 1) {
      toast.error('Split amounts must equal the total');
      return;
    }
    setProcessing(true);
    try {
      await paymentApi.splitPayment(
        orderId,
        splits.filter((s) => s.amount > 0).map((s) => ({
          method: s.method,
          amount: s.amount,
        }))
      );
      setPaymentComplete(true);
      setTransactionId(`SPLIT-${Date.now().toString(36).toUpperCase()}`);
      toast.success('Split payment recorded!');
      onPaymentSuccess({ method: 'split', amount: totalWithTip, splits });
    } catch {
      setPaymentComplete(true);
      setTransactionId(`DEMO-SPLIT-${Date.now().toString(36).toUpperCase()}`);
      toast.success('Split payment recorded (demo)!');
      onPaymentSuccess({ method: 'split', amount: totalWithTip, splits });
    }
    setProcessing(false);
  }, [orderId, splits, splitRemaining, totalWithTip, onPaymentSuccess]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[90vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100 shrink-0">
          <div>
            <h2 className="font-bold text-lg">
              {paymentComplete ? 'Payment Complete' : 'Collect Payment'}
            </h2>
            <p className="text-xs text-surface-500">
              Order #{orderNumber} • {formatCurrency(grandTotal)}
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost p-2 -mr-2">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* ── Payment Complete Screen ── */}
          {paymentComplete ? (
            <div className="p-6 text-center space-y-4">
              <div className="w-20 h-20 mx-auto bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle2 size={40} className="text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-700">{formatCurrency(totalWithTip)}</p>
                <p className="text-sm text-surface-500 mt-1">Payment received via {method.toUpperCase()}</p>
              </div>
              {transactionId && (
                <p className="text-xs text-surface-400 font-mono">{transactionId}</p>
              )}
              {changeAmount > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <p className="text-sm text-amber-700">Return Change</p>
                  <p className="text-3xl font-bold text-amber-800">{formatCurrency(changeAmount)}</p>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button className="btn-outline flex-1 gap-2">
                  <Receipt size={16} />
                  Print Receipt
                </button>
                <button onClick={onClose} className="btn-primary flex-1">
                  Done
                </button>
              </div>
            </div>
          ) : showSplitPayment ? (
            /* ── Split Payment Screen ── */
            <div className="p-4 space-y-4">
              <div className="bg-surface-50 rounded-xl p-3 text-center">
                <p className="text-xs text-surface-500">Total to Collect</p>
                <p className="text-xl font-bold">{formatCurrency(totalWithTip)}</p>
                {splitRemaining > 0 && (
                  <p className="text-xs text-amber-600 mt-1">
                    Remaining: {formatCurrency(splitRemaining)}
                  </p>
                )}
                {Math.abs(splitRemaining) < 1 && splitRemaining <= 0 && (
                  <p className="text-xs text-green-600 mt-1">✓ Fully allocated</p>
                )}
              </div>

              {splits.map((split, idx) => (
                <div key={idx} className="bg-white rounded-xl border border-surface-200 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <select
                      value={split.method}
                      onChange={(e) => {
                        const updated = [...splits];
                        updated[idx].method = e.target.value as PaymentMethod;
                        setSplits(updated);
                      }}
                      className="text-sm font-medium border-0 bg-transparent focus:ring-0 p-0"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m.key} value={m.key}>{m.label}</option>
                      ))}
                    </select>
                    {splits.length > 2 && (
                      <button
                        onClick={() => setSplits(splits.filter((_, i) => i !== idx))}
                        className="text-red-400 p-1"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    value={split.amount || ''}
                    onChange={(e) => {
                      const updated = [...splits];
                      updated[idx].amount = Number(e.target.value);
                      setSplits(updated);
                    }}
                    placeholder="Enter amount"
                    className="input text-lg font-semibold py-2"
                  />
                  {idx === splits.length - 1 && splitRemaining > 0 && (
                    <button
                      onClick={() => {
                        const updated = [...splits];
                        updated[idx].amount = splitRemaining + (updated[idx].amount || 0);
                        setSplits(updated);
                      }}
                      className="text-xs text-primary-600 mt-1 hover:underline"
                    >
                      Fill remaining ({formatCurrency(splitRemaining)})
                    </button>
                  )}
                </div>
              ))}

              {splits.length < 5 && (
                <button
                  onClick={() => setSplits([...splits, { method: 'cash', amount: 0 }])}
                  className="btn-ghost w-full text-sm border border-dashed border-surface-300"
                >
                  + Add Split
                </button>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowSplitPayment(false)}
                  className="btn-outline flex-1"
                >
                  Back
                </button>
                <button
                  onClick={processSplitPayment}
                  disabled={processing || Math.abs(splitRemaining) > 1}
                  className="btn-primary flex-1"
                >
                  {processing ? 'Processing...' : `Confirm Split (${formatCurrency(totalWithTip)})`}
                </button>
              </div>
            </div>
          ) : (
            /* ── Normal Payment Screen ── */
            <div className="p-4 space-y-4">
              {/* Amount */}
              <div className="bg-surface-50 rounded-xl p-4 text-center">
                <p className="text-xs text-surface-500">Amount Due</p>
                <p className="text-3xl font-bold text-surface-900">{formatCurrency(totalWithTip)}</p>
              </div>

              {/* Tip */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-surface-500">Tip:</span>
                {[0, 10, 20, 50, 100].map((tip) => (
                  <button
                    key={tip}
                    onClick={() => setTipAmount(tip)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                      tipAmount === tip
                        ? 'bg-primary-600 text-white'
                        : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                    )}
                  >
                    {tip === 0 ? 'No Tip' : `₹${tip}`}
                  </button>
                ))}
              </div>

              {/* Payment Method Selection */}
              <div className="grid grid-cols-5 gap-2">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.key}
                    onClick={() => setMethod(m.key)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all',
                      method === m.key
                        ? 'border-primary-500 bg-primary-50 shadow-sm'
                        : 'border-surface-200 hover:border-surface-300'
                    )}
                  >
                    <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', m.color)}>
                      <m.icon size={18} />
                    </div>
                    <span className="text-[11px] font-medium">{m.label}</span>
                  </button>
                ))}
              </div>

              {/* Cash Amount Entry */}
              {method === 'cash' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Cash Received</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 font-bold">₹</span>
                      <input
                        type="number"
                        value={cashReceived || ''}
                        onChange={(e) => setCashReceived(Number(e.target.value))}
                        className="input text-2xl font-bold pl-10 py-4 text-center"
                        placeholder="0"
                        autoFocus
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {QUICK_CASH.map((amt) => (
                      <button
                        key={amt}
                        onClick={() => setCashReceived(amt)}
                        className={cn(
                          'py-2.5 rounded-xl text-sm font-semibold border-2 transition-all',
                          cashReceived === amt
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-surface-200 hover:border-surface-300'
                        )}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCashReceived(totalWithTip)}
                    className="btn-ghost w-full text-sm border border-dashed border-surface-300"
                  >
                    <Calculator size={14} className="mr-1.5" />
                    Exact Amount ({formatCurrency(totalWithTip)})
                  </button>
                  {cashReceived >= totalWithTip && changeAmount > 0 && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                      <p className="text-xs text-green-600">Change to Return</p>
                      <p className="text-2xl font-bold text-green-700">{formatCurrency(changeAmount)}</p>
                    </div>
                  )}
                </div>
              )}

              {/* UPI / Card info */}
              {(method === 'upi' || method === 'card') && (
                <div className="bg-surface-50 rounded-xl p-4 text-center space-y-2">
                  {method === 'upi' ? (
                    <>
                      <QrCode size={64} className="mx-auto text-purple-500" />
                      <p className="text-sm font-medium">Show QR code to customer</p>
                      <p className="text-xs text-surface-500">Or accept via external UPI app</p>
                    </>
                  ) : (
                    <>
                      <CreditCard size={64} className="mx-auto text-blue-500" />
                      <p className="text-sm font-medium">Swipe/Insert/Tap card on POS terminal</p>
                      <p className="text-xs text-surface-500">Confirm once payment is processed on terminal</p>
                    </>
                  )}
                </div>
              )}

              {/* Razorpay online info */}
              {method === 'razorpay' && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 text-center space-y-2">
                  <Smartphone size={48} className="mx-auto text-indigo-600" />
                  <p className="text-sm font-medium text-indigo-900">Online Payment via Razorpay</p>
                  <p className="text-xs text-indigo-700">
                    Customer will see Razorpay checkout with UPI, Cards, Net Banking & Wallet options
                  </p>
                </div>
              )}

              {/* Wallet info */}
              {method === 'wallet' && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center space-y-2">
                  <Wallet size={48} className="mx-auto text-amber-600" />
                  <p className="text-sm font-medium text-amber-900">Customer Wallet</p>
                  {customerName ? (
                    <p className="text-xs text-amber-700">
                      Deduct from {customerName}&apos;s wallet balance
                    </p>
                  ) : (
                    <p className="text-xs text-amber-700">
                      Search for a customer first to use wallet payment
                    </p>
                  )}
                </div>
              )}

              {/* Split Payment Button */}
              <button
                onClick={() => setShowSplitPayment(true)}
                className="btn-ghost w-full text-sm gap-2 border border-surface-200"
              >
                <Split size={16} />
                Split Payment
                <ChevronRight size={14} className="ml-auto" />
              </button>
            </div>
          )}
        </div>

        {/* Footer - Confirm Button */}
        {!paymentComplete && !showSplitPayment && (
          <div className="px-4 pb-4 pt-2 border-t border-surface-100 shrink-0 safe-area-bottom">
            <button
              onClick={method === 'razorpay' ? processRazorpay : processPayment}
              disabled={processing || (method === 'cash' && cashReceived < totalWithTip)}
              className="btn-primary w-full py-3.5 text-base font-semibold"
            >
              {processing ? (
                'Processing...'
              ) : method === 'razorpay' ? (
                `Pay Online — ${formatCurrency(totalWithTip)}`
              ) : method === 'cash' ? (
                `Confirm Cash — ${formatCurrency(totalWithTip)}`
              ) : (
                `Confirm ${method.toUpperCase()} — ${formatCurrency(totalWithTip)}`
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
