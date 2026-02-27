'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Receipt, Save, Plus, Trash2, X,
  ToggleLeft, ToggleRight, FileText, Calculator,
  Building2, AlertTriangle, Download, IndianRupee,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaxSlab {
  id: string;
  rate: number;
  label: string;
  hsn_code: string;
  is_default: boolean;
}

export default function TaxSettingsPage() {
  const [saving, setSaving] = useState(false);

  // GST Registration
  const [gstConfig, setGstConfig] = useState({
    gstin: '',
    legal_name: '',
    trade_name: '',
    state_code: '27', // Maharashtra
    pan: '',
    registered: true,
    composition_scheme: false,
  });

  // Tax Slabs
  const [taxSlabs, setTaxSlabs] = useState<TaxSlab[]>([
    { id: 'ts-1', rate: 0, label: 'Exempt', hsn_code: '', is_default: false },
    { id: 'ts-2', rate: 5, label: '5% GST', hsn_code: '9963', is_default: true },
    { id: 'ts-3', rate: 12, label: '12% GST', hsn_code: '9963', is_default: false },
    { id: 'ts-4', rate: 18, label: '18% GST', hsn_code: '9963', is_default: false },
    { id: 'ts-5', rate: 28, label: '28% GST', hsn_code: '9963', is_default: false },
  ]);

  // Tax Behavior
  const [taxBehavior, setTaxBehavior] = useState({
    default_inclusive: true,
    show_tax_on_bill: true,
    split_cgst_sgst: true,
    show_hsn: false,
    round_off: true,
    round_method: 'nearest' as 'nearest' | 'up' | 'down',
    apply_cess: false,
    cess_rate: 0,
    service_charge: false,
    service_charge_rate: 10,
    service_charge_taxable: false,
  });

  // E-Invoice
  const [eInvoice, setEInvoice] = useState({
    enabled: false,
    api_key: '',
    api_secret: '',
    gstin_auth: '',
    auto_generate: false,
  });

  const STATES = [
    { code: '07', name: 'Delhi' }, { code: '27', name: 'Maharashtra' },
    { code: '29', name: 'Karnataka' }, { code: '33', name: 'Tamil Nadu' },
    { code: '36', name: 'Telangana' }, { code: '09', name: 'Uttar Pradesh' },
    { code: '06', name: 'Haryana' }, { code: '08', name: 'Rajasthan' },
    { code: '24', name: 'Gujarat' }, { code: '19', name: 'West Bengal' },
    { code: '21', name: 'Odisha' }, { code: '32', name: 'Kerala' },
    { code: '03', name: 'Punjab' }, { code: '23', name: 'Madhya Pradesh' },
  ].sort((a, b) => a.name.localeCompare(b.name));

  const addTaxSlab = () => {
    setTaxSlabs((prev) => [...prev, {
      id: `ts-${Date.now()}`,
      rate: 0,
      label: '',
      hsn_code: '',
      is_default: false,
    }]);
  };

  const removeTaxSlab = (id: string) => {
    setTaxSlabs((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 1000));
    toast.success('Tax settings saved!');
    setSaving(false);
  };

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Link href="/settings" className="btn-ghost p-2 -ml-2"><ArrowLeft size={20} /></Link>
          <div>
            <h1 className="font-bold text-lg flex items-center gap-2">
              <Receipt size={20} className="text-primary-600" />
              GST & Tax Settings
            </h1>
            <p className="text-xs text-surface-500">Configure GST, tax slabs & compliance</p>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        {/* GST Registration */}
        <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-4">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <Building2 size={16} />
            GST Registration Details
          </h3>

          <div className="flex items-center justify-between bg-surface-50 rounded-lg p-3">
            <div>
              <p className="text-sm font-medium">GST Registered</p>
              <p className="text-xs text-surface-500">Is your business GST registered?</p>
            </div>
            <button onClick={() => setGstConfig((p) => ({ ...p, registered: !p.registered }))}>
              {gstConfig.registered ? <ToggleRight size={32} className="text-primary-600" /> : <ToggleLeft size={32} className="text-surface-300" />}
            </button>
          </div>

          {gstConfig.registered && (
            <>
              <div>
                <label className="text-sm font-medium mb-1 block">GSTIN <span className="text-danger">*</span></label>
                <input
                  type="text"
                  value={gstConfig.gstin}
                  onChange={(e) => setGstConfig((p) => ({ ...p, gstin: e.target.value.toUpperCase() }))}
                  placeholder="22AAAAA0000A1Z5"
                  className="input font-mono text-sm uppercase"
                  maxLength={15}
                />
                <p className="text-[10px] text-surface-400 mt-1">15-digit GST Identification Number</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Legal Name</label>
                  <input
                    type="text"
                    value={gstConfig.legal_name}
                    onChange={(e) => setGstConfig((p) => ({ ...p, legal_name: e.target.value }))}
                    className="input text-sm"
                    placeholder="Registered business name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Trade Name</label>
                  <input
                    type="text"
                    value={gstConfig.trade_name}
                    onChange={(e) => setGstConfig((p) => ({ ...p, trade_name: e.target.value }))}
                    className="input text-sm"
                    placeholder="Restaurant brand name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">State</label>
                  <select
                    value={gstConfig.state_code}
                    onChange={(e) => setGstConfig((p) => ({ ...p, state_code: e.target.value }))}
                    className="input text-sm"
                  >
                    {STATES.map((s) => (
                      <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">PAN</label>
                  <input
                    type="text"
                    value={gstConfig.pan}
                    onChange={(e) => setGstConfig((p) => ({ ...p, pan: e.target.value.toUpperCase() }))}
                    className="input text-sm font-mono uppercase"
                    placeholder="AAAAA0000A"
                    maxLength={10}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Composition Scheme</p>
                  <p className="text-xs text-surface-500">Are you under GST composition scheme?</p>
                </div>
                <button onClick={() => setGstConfig((p) => ({ ...p, composition_scheme: !p.composition_scheme }))}>
                  {gstConfig.composition_scheme ? <ToggleRight size={32} className="text-primary-600" /> : <ToggleLeft size={32} className="text-surface-300" />}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Tax Slabs */}
        <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <Calculator size={16} />
              Tax Slabs
            </h3>
            <button onClick={addTaxSlab} className="text-xs text-primary-600 flex items-center gap-1">
              <Plus size={12} /> Add Slab
            </button>
          </div>

          {taxSlabs.map((slab) => (
            <div key={slab.id} className="flex items-center gap-3 bg-surface-50 rounded-lg p-3">
              <div className="flex-1 grid grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] text-surface-400 uppercase">Rate %</label>
                  <input
                    type="number"
                    value={slab.rate}
                    onChange={(e) => setTaxSlabs((prev) => prev.map((s) => s.id === slab.id ? { ...s, rate: Number(e.target.value) } : s))}
                    className="input py-1.5 text-sm mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-surface-400 uppercase">Label</label>
                  <input
                    type="text"
                    value={slab.label}
                    onChange={(e) => setTaxSlabs((prev) => prev.map((s) => s.id === slab.id ? { ...s, label: e.target.value } : s))}
                    className="input py-1.5 text-sm mt-0.5"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-surface-400 uppercase">HSN Code</label>
                  <input
                    type="text"
                    value={slab.hsn_code}
                    onChange={(e) => setTaxSlabs((prev) => prev.map((s) => s.id === slab.id ? { ...s, hsn_code: e.target.value } : s))}
                    className="input py-1.5 text-sm mt-0.5"
                    placeholder="9963"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <button
                    onClick={() => setTaxSlabs((prev) => prev.map((s) => ({ ...s, is_default: s.id === slab.id })))}
                    className={cn(
                      'text-[10px] px-2 py-1.5 rounded-lg font-medium',
                      slab.is_default ? 'bg-primary-100 text-primary-700' : 'bg-surface-200 text-surface-500'
                    )}
                  >
                    {slab.is_default ? 'Default' : 'Set Default'}
                  </button>
                  <button onClick={() => removeTaxSlab(slab.id)} className="p-1.5 text-red-400">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tax Behavior */}
        <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-3">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <IndianRupee size={16} />
            Tax Behavior
          </h3>

          {[
            { key: 'default_inclusive', label: 'Tax Inclusive Pricing', desc: 'Menu prices include GST by default' },
            { key: 'show_tax_on_bill', label: 'Show Tax on Bill', desc: 'Display GST breakup on customer bill' },
            { key: 'split_cgst_sgst', label: 'Split CGST/SGST', desc: 'Show CGST and SGST separately' },
            { key: 'show_hsn', label: 'Show HSN/SAC Code', desc: 'Display HSN code on invoices' },
            { key: 'round_off', label: 'Round Off Total', desc: 'Round the final bill total' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between py-1">
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-surface-500">{item.desc}</p>
              </div>
              <button onClick={() => setTaxBehavior((p: any) => ({ ...p, [item.key]: !p[item.key] }))}>
                {(taxBehavior as any)[item.key] ? (
                  <ToggleRight size={32} className="text-primary-600" />
                ) : (
                  <ToggleLeft size={32} className="text-surface-300" />
                )}
              </button>
            </div>
          ))}

          {taxBehavior.round_off && (
            <div className="flex items-center gap-2 pl-4">
              <span className="text-xs text-surface-500">Round method:</span>
              {(['nearest', 'up', 'down'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setTaxBehavior((p) => ({ ...p, round_method: m }))}
                  className={cn(
                    'text-xs px-3 py-1.5 rounded-lg font-medium',
                    taxBehavior.round_method === m ? 'bg-primary-100 text-primary-700' : 'bg-surface-100 text-surface-500'
                  )}
                >
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Service Charge */}
        <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-3">
          <h3 className="font-semibold text-sm">Service Charge</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Apply Service Charge</p>
              <p className="text-xs text-surface-500">Add service charge to dine-in orders</p>
            </div>
            <button onClick={() => setTaxBehavior((p) => ({ ...p, service_charge: !p.service_charge }))}>
              {taxBehavior.service_charge ? <ToggleRight size={32} className="text-primary-600" /> : <ToggleLeft size={32} className="text-surface-300" />}
            </button>
          </div>
          {taxBehavior.service_charge && (
            <div className="grid grid-cols-2 gap-3 pl-4">
              <div>
                <label className="text-xs font-medium mb-1 block">Rate (%)</label>
                <input
                  type="number"
                  value={taxBehavior.service_charge_rate}
                  onChange={(e) => setTaxBehavior((p) => ({ ...p, service_charge_rate: Number(e.target.value) }))}
                  className="input py-2 text-sm"
                />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={taxBehavior.service_charge_taxable}
                    onChange={(e) => setTaxBehavior((p) => ({ ...p, service_charge_taxable: e.target.checked }))}
                    className="w-4 h-4 rounded"
                  />
                  Taxable (GST on SC)
                </label>
              </div>
            </div>
          )}
        </div>

        {/* E-Invoice (Future-Ready) */}
        <div className="bg-white rounded-xl border border-surface-100 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <FileText size={16} />
              E-Invoicing (IRP)
              <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Coming Soon</span>
            </h3>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Enable E-Invoicing</p>
              <p className="text-xs text-surface-500">Generate e-invoices via GST portal</p>
            </div>
            <button onClick={() => setEInvoice((p) => ({ ...p, enabled: !p.enabled }))}>
              {eInvoice.enabled ? <ToggleRight size={32} className="text-primary-600" /> : <ToggleLeft size={32} className="text-surface-300" />}
            </button>
          </div>
          {eInvoice.enabled && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
              <AlertTriangle size={16} className="text-amber-600 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-700">
                E-invoicing integration requires GSTN API credentials. This feature will be available in a future update.
              </p>
            </div>
          )}
        </div>

        {/* Export */}
        <div className="bg-white rounded-xl border border-surface-100 p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Export GST Report</p>
            <p className="text-xs text-surface-500">Download GSTR-1 compatible report</p>
          </div>
          <button className="btn-outline text-sm gap-1.5">
            <Download size={14} />
            Export
          </button>
        </div>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary w-full py-3.5 text-base font-semibold sticky bottom-4"
        >
          <Save size={18} className="mr-2" />
          {saving ? 'Saving...' : 'Save Tax Settings'}
        </button>
      </div>
    </div>
  );
}
