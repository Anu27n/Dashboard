'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  ArrowLeft, CreditCard, Wallet, QrCode, Smartphone,
  IndianRupee, Shield, Eye, EyeOff, Save, TestTube,
  ToggleLeft, ToggleRight, ExternalLink, AlertTriangle,
  CheckCircle2, XCircle, RefreshCw, Receipt, Settings2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaymentMethod {
  id: string;
  name: string;
  icon: any;
  enabled: boolean;
  description: string;
}

interface RazorpayConfig {
  key_id: string;
  key_secret: string;
  webhook_secret: string;
  mode: 'test' | 'live';
  auto_capture: boolean;
  payment_capture_delay: number;
  currency: string;
  description: string;
  prefill_contact: boolean;
  prefill_email: boolean;
  send_sms_hash: boolean;
  retry_enabled: boolean;
  max_retries: number;
  theme_color: string;
  logo_url: string;
}

interface UPIConfig {
  enabled: boolean;
  vpa: string;
  merchant_name: string;
  qr_type: 'static' | 'dynamic';
  show_qr_on_receipt: boolean;
}

export default function PaymentSettingsPage() {
  const [activeTab, setActiveTab] = useState<'methods' | 'razorpay' | 'upi' | 'receipts'>('methods');
  const [showSecret, setShowSecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [saving, setSaving] = useState(false);

  // Payment Methods State
  const [methods, setMethods] = useState<PaymentMethod[]>([
    { id: 'cash', name: 'Cash', icon: IndianRupee, enabled: true, description: 'Accept cash payments at counter' },
    { id: 'upi', name: 'UPI', icon: QrCode, enabled: true, description: 'Google Pay, PhonePe, Paytm & more' },
    { id: 'card', name: 'Card (POS Terminal)', icon: CreditCard, enabled: true, description: 'Debit/Credit card via card machine' },
    { id: 'razorpay', name: 'Razorpay Online', icon: Smartphone, enabled: false, description: 'Online payment via Razorpay gateway' },
    { id: 'wallet', name: 'Customer Wallet', icon: Wallet, enabled: true, description: 'Deduct from customer wallet balance' },
  ]);

  // Razorpay Config State
  const [razorpay, setRazorpay] = useState<RazorpayConfig>({
    key_id: '',
    key_secret: '',
    webhook_secret: '',
    mode: 'test',
    auto_capture: true,
    payment_capture_delay: 0,
    currency: 'INR',
    description: 'Restaurant Order Payment',
    prefill_contact: true,
    prefill_email: true,
    send_sms_hash: false,
    retry_enabled: true,
    max_retries: 3,
    theme_color: '#4F46E5',
    logo_url: '',
  });

  // UPI Config State
  const [upi, setUpi] = useState<UPIConfig>({
    enabled: true,
    vpa: '',
    merchant_name: '',
    qr_type: 'static',
    show_qr_on_receipt: true,
  });

  // Receipt Config
  const [receiptConfig, setReceiptConfig] = useState({
    show_payment_mode: true,
    show_transaction_id: true,
    show_upi_qr: false,
    show_tip_line: true,
    footer_text: 'Thank you for dining with us!',
    gst_on_receipt: true,
    print_duplicate: false,
  });

  const toggleMethod = (id: string) => {
    setMethods((prev) =>
      prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m))
    );
  };

  const testRazorpayConnection = async () => {
    if (!razorpay.key_id || !razorpay.key_secret) {
      toast.error('Please enter API Key and Secret first');
      return;
    }
    setTesting(true);
    setTestResult(null);
    // Simulate API test
    await new Promise((r) => setTimeout(r, 2000));
    if (razorpay.key_id.startsWith('rzp_test_') || razorpay.key_id.startsWith('rzp_live_')) {
      setTestResult('success');
      toast.success('Razorpay connection successful!');
    } else {
      setTestResult('error');
      toast.error('Invalid API key format. Should start with rzp_test_ or rzp_live_');
    }
    setTesting(false);
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 1000));
    toast.success('Payment settings saved successfully!');
    setSaving(false);
  };

  const tabs = [
    { key: 'methods', label: 'Payment Methods', icon: CreditCard },
    { key: 'razorpay', label: 'Razorpay', icon: Smartphone },
    { key: 'upi', label: 'UPI Settings', icon: QrCode },
    { key: 'receipts', label: 'Receipt Config', icon: Receipt },
  ] as const;

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Header */}
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Link href="/settings" className="btn-ghost p-2 -ml-2">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="font-bold text-lg flex items-center gap-2">
              <CreditCard size={20} className="text-primary-600" />
              Payment Settings
            </h1>
            <p className="text-xs text-surface-500">Configure payment methods & gateway</p>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        {/* Tabs */}
        <div className="bg-white rounded-xl border border-surface-100 p-1 flex gap-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                activeTab === key
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-surface-600 hover:bg-surface-50'
              )}
            >
              <Icon size={16} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* ── Payment Methods Tab ─── */}
        {activeTab === 'methods' && (
          <div className="space-y-3">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-3">
              <Shield size={18} className="text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-900">Enable the payment methods your restaurant accepts</p>
                <p className="text-xs text-blue-700 mt-0.5">Enabled methods will appear during checkout on the POS</p>
              </div>
            </div>

            {methods.map((method) => (
              <div
                key={method.id}
                className="bg-white rounded-xl border border-surface-100 p-4 flex items-center gap-4"
              >
                <div className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center',
                  method.enabled ? 'bg-primary-100' : 'bg-surface-100'
                )}>
                  <method.icon size={22} className={method.enabled ? 'text-primary-600' : 'text-surface-400'} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">{method.name}</p>
                  <p className="text-xs text-surface-500">{method.description}</p>
                  {method.id === 'razorpay' && !razorpay.key_id && method.enabled && (
                    <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                      <AlertTriangle size={12} /> Configure API keys in Razorpay tab first
                    </p>
                  )}
                </div>
                <button
                  onClick={() => toggleMethod(method.id)}
                  className="shrink-0"
                >
                  {method.enabled ? (
                    <ToggleRight size={36} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={36} className="text-surface-300" />
                  )}
                </button>
              </div>
            ))}

            {/* Split Payment Info */}
            <div className="bg-white rounded-xl border border-surface-100 p-4">
              <h3 className="font-semibold text-sm mb-3">Split Payment Settings</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Allow Split Payments</p>
                    <p className="text-xs text-surface-500">Customer can pay with multiple methods</p>
                  </div>
                  <ToggleRight size={32} className="text-primary-600" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Max Payment Splits</p>
                    <p className="text-xs text-surface-500">Maximum payment parts per order</p>
                  </div>
                  <select className="input w-20 py-2 text-sm text-center" defaultValue="3">
                    <option>2</option>
                    <option>3</option>
                    <option>4</option>
                    <option>5</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Razorpay Tab ─── */}
        {activeTab === 'razorpay' && (
          <div className="space-y-4">
            {/* Mode Selector */}
            <div className="bg-white rounded-xl border border-surface-100 p-4">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Settings2 size={16} />
                Environment
              </h3>
              <div className="flex gap-3">
                <button
                  onClick={() => setRazorpay((p) => ({ ...p, mode: 'test' }))}
                  className={cn(
                    'flex-1 rounded-xl border-2 p-4 text-center transition-all',
                    razorpay.mode === 'test'
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-surface-200 hover:border-surface-300'
                  )}
                >
                  <TestTube size={24} className={cn('mx-auto mb-2', razorpay.mode === 'test' ? 'text-amber-600' : 'text-surface-400')} />
                  <p className="font-semibold text-sm">Test Mode</p>
                  <p className="text-[10px] text-surface-500 mt-1">Use test keys for development</p>
                </button>
                <button
                  onClick={() => setRazorpay((p) => ({ ...p, mode: 'live' }))}
                  className={cn(
                    'flex-1 rounded-xl border-2 p-4 text-center transition-all',
                    razorpay.mode === 'live'
                      ? 'border-green-500 bg-green-50'
                      : 'border-surface-200 hover:border-surface-300'
                  )}
                >
                  <Shield size={24} className={cn('mx-auto mb-2', razorpay.mode === 'live' ? 'text-green-600' : 'text-surface-400')} />
                  <p className="font-semibold text-sm">Live Mode</p>
                  <p className="text-[10px] text-surface-500 mt-1">Accept real payments</p>
                </button>
              </div>
              {razorpay.mode === 'live' && (
                <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                  <AlertTriangle size={16} className="text-red-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-red-700">
                    Live mode processes real payments. Ensure your Razorpay account is fully verified and activated.
                  </p>
                </div>
              )}
            </div>

            {/* API Keys */}
            <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-4">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Shield size={16} />
                API Credentials
                <a
                  href="https://dashboard.razorpay.com/app/keys"
                  target="_blank"
                  rel="noopener"
                  className="text-xs text-primary-600 hover:underline flex items-center gap-1 ml-auto"
                >
                  Get keys <ExternalLink size={12} />
                </a>
              </h3>

              <div>
                <label className="text-sm font-medium mb-1 block">
                  API Key ID <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={razorpay.key_id}
                  onChange={(e) => setRazorpay((p) => ({ ...p, key_id: e.target.value }))}
                  placeholder={razorpay.mode === 'test' ? 'rzp_test_xxxxxxxxxx' : 'rzp_live_xxxxxxxxxx'}
                  className="input font-mono text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1 flex items-center justify-between">
                  <span>API Key Secret <span className="text-danger">*</span></span>
                  <button
                    onClick={() => setShowSecret(!showSecret)}
                    className="text-xs text-primary-600 flex items-center gap-1"
                  >
                    {showSecret ? <EyeOff size={12} /> : <Eye size={12} />}
                    {showSecret ? 'Hide' : 'Show'}
                  </button>
                </label>
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={razorpay.key_secret}
                  onChange={(e) => setRazorpay((p) => ({ ...p, key_secret: e.target.value }))}
                  placeholder="Enter your API secret"
                  className="input font-mono text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1 flex items-center justify-between">
                  <span>Webhook Secret</span>
                  <button
                    onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                    className="text-xs text-primary-600 flex items-center gap-1"
                  >
                    {showWebhookSecret ? <EyeOff size={12} /> : <Eye size={12} />}
                    {showWebhookSecret ? 'Hide' : 'Show'}
                  </button>
                </label>
                <input
                  type={showWebhookSecret ? 'text' : 'password'}
                  value={razorpay.webhook_secret}
                  onChange={(e) => setRazorpay((p) => ({ ...p, webhook_secret: e.target.value }))}
                  placeholder="Webhook secret from Razorpay dashboard"
                  className="input font-mono text-sm"
                />
                <p className="text-[10px] text-surface-400 mt-1">
                  Set webhook URL in Razorpay dashboard: https://yourdomain.com/api/webhooks/razorpay
                </p>
              </div>

              {/* Test Connection */}
              <div className="flex items-center gap-3">
                <button
                  onClick={testRazorpayConnection}
                  disabled={testing}
                  className="btn-outline text-sm gap-2"
                >
                  {testing ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : testResult === 'success' ? (
                    <CheckCircle2 size={16} className="text-green-600" />
                  ) : testResult === 'error' ? (
                    <XCircle size={16} className="text-red-600" />
                  ) : (
                    <TestTube size={16} />
                  )}
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>
                {testResult === 'success' && (
                  <span className="text-xs text-green-600 font-medium">Connection verified!</span>
                )}
                {testResult === 'error' && (
                  <span className="text-xs text-red-600 font-medium">Connection failed</span>
                )}
              </div>
            </div>

            {/* Payment Options */}
            <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-4">
              <h3 className="font-semibold text-sm">Payment Options</h3>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Auto Capture Payments</p>
                  <p className="text-xs text-surface-500">Automatically capture authorized payments</p>
                </div>
                <button onClick={() => setRazorpay((p) => ({ ...p, auto_capture: !p.auto_capture }))}>
                  {razorpay.auto_capture ? (
                    <ToggleRight size={32} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={32} className="text-surface-300" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Enable Retry</p>
                  <p className="text-xs text-surface-500">Allow customers to retry failed payments</p>
                </div>
                <button onClick={() => setRazorpay((p) => ({ ...p, retry_enabled: !p.retry_enabled }))}>
                  {razorpay.retry_enabled ? (
                    <ToggleRight size={32} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={32} className="text-surface-300" />
                  )}
                </button>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Payment Description</label>
                <input
                  type="text"
                  value={razorpay.description}
                  onChange={(e) => setRazorpay((p) => ({ ...p, description: e.target.value }))}
                  className="input text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Currency</label>
                  <select
                    value={razorpay.currency}
                    onChange={(e) => setRazorpay((p) => ({ ...p, currency: e.target.value }))}
                    className="input text-sm"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Max Retries</label>
                  <select
                    value={razorpay.max_retries}
                    onChange={(e) => setRazorpay((p) => ({ ...p, max_retries: Number(e.target.value) }))}
                    className="input text-sm"
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={5}>5</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Checkout Customization */}
            <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-4">
              <h3 className="font-semibold text-sm">Checkout Customization</h3>

              <div>
                <label className="text-sm font-medium mb-1 block">Theme Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={razorpay.theme_color}
                    onChange={(e) => setRazorpay((p) => ({ ...p, theme_color: e.target.value }))}
                    className="w-10 h-10 rounded-lg cursor-pointer border border-surface-200"
                  />
                  <input
                    type="text"
                    value={razorpay.theme_color}
                    onChange={(e) => setRazorpay((p) => ({ ...p, theme_color: e.target.value }))}
                    className="input text-sm font-mono flex-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Logo URL</label>
                <input
                  type="url"
                  value={razorpay.logo_url}
                  onChange={(e) => setRazorpay((p) => ({ ...p, logo_url: e.target.value }))}
                  placeholder="https://yourdomain.com/logo.png"
                  className="input text-sm"
                />
                <p className="text-[10px] text-surface-400 mt-1">Recommended: 256×256px PNG</p>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Pre-fill Customer Phone</p>
                  <p className="text-xs text-surface-500">Auto-fill phone from customer profile</p>
                </div>
                <button onClick={() => setRazorpay((p) => ({ ...p, prefill_contact: !p.prefill_contact }))}>
                  {razorpay.prefill_contact ? (
                    <ToggleRight size={32} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={32} className="text-surface-300" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Pre-fill Customer Email</p>
                  <p className="text-xs text-surface-500">Auto-fill email from customer profile</p>
                </div>
                <button onClick={() => setRazorpay((p) => ({ ...p, prefill_email: !p.prefill_email }))}>
                  {razorpay.prefill_email ? (
                    <ToggleRight size={32} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={32} className="text-surface-300" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── UPI Tab ─── */}
        {activeTab === 'upi' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-4">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <QrCode size={16} />
                UPI Configuration
              </h3>

              <div>
                <label className="text-sm font-medium mb-1 block">
                  UPI VPA (Virtual Payment Address) <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={upi.vpa}
                  onChange={(e) => setUpi((p) => ({ ...p, vpa: e.target.value }))}
                  placeholder="yourrestaurant@upi"
                  className="input text-sm"
                />
                <p className="text-[10px] text-surface-400 mt-1">e.g. business@paytm, restaurant@ybl</p>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Merchant Name</label>
                <input
                  type="text"
                  value={upi.merchant_name}
                  onChange={(e) => setUpi((p) => ({ ...p, merchant_name: e.target.value }))}
                  placeholder="Your Restaurant Name"
                  className="input text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">QR Code Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setUpi((p) => ({ ...p, qr_type: 'static' }))}
                    className={cn(
                      'rounded-xl border-2 p-3 text-center transition-all text-sm',
                      upi.qr_type === 'static'
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-surface-200'
                    )}
                  >
                    <p className="font-medium">Static QR</p>
                    <p className="text-[10px] text-surface-500 mt-0.5">Customer enters amount</p>
                  </button>
                  <button
                    onClick={() => setUpi((p) => ({ ...p, qr_type: 'dynamic' }))}
                    className={cn(
                      'rounded-xl border-2 p-3 text-center transition-all text-sm',
                      upi.qr_type === 'dynamic'
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-surface-200'
                    )}
                  >
                    <p className="font-medium">Dynamic QR</p>
                    <p className="text-[10px] text-surface-500 mt-0.5">Amount pre-filled (Razorpay)</p>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Show QR on Receipt</p>
                  <p className="text-xs text-surface-500">Print UPI QR code on customer receipts</p>
                </div>
                <button onClick={() => setUpi((p) => ({ ...p, show_qr_on_receipt: !p.show_qr_on_receipt }))}>
                  {upi.show_qr_on_receipt ? (
                    <ToggleRight size={32} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={32} className="text-surface-300" />
                  )}
                </button>
              </div>
            </div>

            {/* QR Preview */}
            {upi.vpa && (
              <div className="bg-white rounded-xl border border-surface-100 p-6 text-center">
                <h3 className="font-semibold text-sm mb-3">QR Code Preview</h3>
                <div className="w-48 h-48 mx-auto bg-surface-100 rounded-xl flex items-center justify-center border-2 border-dashed border-surface-300">
                  <div className="text-center">
                    <QrCode size={64} className="mx-auto text-surface-400 mb-2" />
                    <p className="text-xs text-surface-500">QR will generate<br />with your VPA</p>
                  </div>
                </div>
                <p className="text-xs text-surface-500 mt-3">{upi.vpa}</p>
                {upi.merchant_name && (
                  <p className="text-sm font-medium text-surface-700 mt-1">{upi.merchant_name}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Receipt Config Tab ─── */}
        {activeTab === 'receipts' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Receipt size={16} />
                Receipt Payment Info
              </h3>

              {[
                { key: 'show_payment_mode', label: 'Show Payment Mode', desc: 'Display payment method on receipt' },
                { key: 'show_transaction_id', label: 'Show Transaction ID', desc: 'Print online payment reference' },
                { key: 'show_upi_qr', label: 'Show UPI QR Code', desc: 'Add QR code on receipt for tips/feedback' },
                { key: 'show_tip_line', label: 'Show Tip Line', desc: 'Add a line for cash tip amount' },
                { key: 'gst_on_receipt', label: 'Show GST Breakdown', desc: 'Show CGST/SGST on receipt' },
                { key: 'print_duplicate', label: 'Print Duplicate Copy', desc: 'Auto-print merchant copy' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-1">
                  <div>
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-surface-500">{item.desc}</p>
                  </div>
                  <button
                    onClick={() =>
                      setReceiptConfig((p: any) => ({ ...p, [item.key]: !p[item.key] }))
                    }
                  >
                    {(receiptConfig as any)[item.key] ? (
                      <ToggleRight size={32} className="text-primary-600" />
                    ) : (
                      <ToggleLeft size={32} className="text-surface-300" />
                    )}
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-xl border border-surface-100 p-4">
              <h3 className="font-semibold text-sm mb-3">Receipt Footer</h3>
              <textarea
                value={receiptConfig.footer_text}
                onChange={(e) => setReceiptConfig((p) => ({ ...p, footer_text: e.target.value }))}
                className="input min-h-[80px] resize-none"
                placeholder="Thank you message..."
              />
            </div>
          </div>
        )}

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary w-full py-3.5 text-base font-semibold sticky bottom-4"
        >
          {saving ? (
            <RefreshCw size={18} className="animate-spin mr-2" />
          ) : (
            <Save size={18} className="mr-2" />
          )}
          {saving ? 'Saving...' : 'Save Payment Settings'}
        </button>
      </div>
    </div>
  );
}
