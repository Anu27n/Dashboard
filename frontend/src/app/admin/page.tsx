'use client';

import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Shield, Users, Building2, CreditCard, BarChart3,
  Search, Plus, Edit3, Trash2, X, Save, Eye,
  ToggleLeft, ToggleRight, TrendingUp, AlertTriangle,
  Clock, Check, Crown, Zap, Activity, RefreshCw,
  DollarSign, Calendar, ArrowUp, ArrowDown,
} from 'lucide-react';
import { cn, formatCurrency, formatDate } from '@/lib/utils';

// Demo Data
const DEMO_TENANTS = [
  { id: 't1', name: "Anubhav's Restaurant", slug: 'anubhav-restaurant', owner: 'Anubhav', email: 'anubhav@test.com', phone: '9876543210', plan: 'premium', status: 'active', branches: 3, staff: 12, orders_today: 47, revenue_today: 42350, created: '2024-06-15', trial_ends: null, subscription_amount: 4999 },
  { id: 't2', name: 'Spice Garden', slug: 'spice-garden', owner: 'Rahul Verma', email: 'rahul@spicegarden.com', phone: '9876543211', plan: 'standard', status: 'active', branches: 1, staff: 6, orders_today: 23, revenue_today: 18700, created: '2024-09-01', trial_ends: null, subscription_amount: 2499 },
  { id: 't3', name: 'Curry House', slug: 'curry-house', owner: 'Priya Shah', email: 'priya@curryhouse.com', phone: '9876543212', plan: 'trial', status: 'trial', branches: 1, staff: 3, orders_today: 8, revenue_today: 6500, created: '2025-01-01', trial_ends: '2025-01-31', subscription_amount: 0 },
  { id: 't4', name: 'Biryani Express', slug: 'biryani-express', owner: 'Ahmed Khan', email: 'ahmed@biryaniexpress.com', phone: '9876543213', plan: 'standard', status: 'suspended', branches: 2, staff: 8, orders_today: 0, revenue_today: 0, created: '2024-07-20', trial_ends: null, subscription_amount: 2499 },
  { id: 't5', name: 'Noodle Box', slug: 'noodle-box', owner: 'Wei Chen', email: 'wei@noodlebox.com', phone: '9876543214', plan: 'basic', status: 'active', branches: 1, staff: 4, orders_today: 15, revenue_today: 12200, created: '2024-11-10', trial_ends: null, subscription_amount: 999 },
];

const PLANS = [
  { id: 'basic', name: 'Basic', price: 999, color: 'bg-surface-100 text-surface-700', features: ['1 Branch', '5 Staff', 'POS + KDS', 'Basic Reports'] },
  { id: 'standard', name: 'Standard', price: 2499, color: 'bg-blue-100 text-blue-700', features: ['3 Branches', '15 Staff', 'Full POS Suite', 'Advanced Reports', 'Online Ordering', 'Inventory'] },
  { id: 'premium', name: 'Premium', price: 4999, color: 'bg-purple-100 text-purple-700', features: ['Unlimited Branches', 'Unlimited Staff', 'Everything', 'Priority Support', 'Custom Domain', 'API Access'] },
  { id: 'enterprise', name: 'Enterprise', price: 9999, color: 'bg-amber-100 text-amber-700', features: ['White Label', 'Dedicated Server', 'SLA', 'On-premise Option', 'Custom Development'] },
];

const DEMO_USAGE = [
  { date: '2025-01-15', tenants: 5, orders: 93, revenue: 79750, new_signups: 0 },
  { date: '2025-01-14', tenants: 5, orders: 105, revenue: 87300, new_signups: 1 },
  { date: '2025-01-13', tenants: 4, orders: 78, revenue: 63200, new_signups: 0 },
  { date: '2025-01-12', tenants: 4, orders: 92, revenue: 76800, new_signups: 0 },
  { date: '2025-01-11', tenants: 4, orders: 110, revenue: 94500, new_signups: 0 },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'tenants' | 'plans' | 'billing'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [tenants, setTenants] = useState(DEMO_TENANTS);
  const [selectedTenant, setSelectedTenant] = useState<string | null>(null);
  const [showTenantModal, setShowTenantModal] = useState(false);

  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      const matchesSearch = !searchQuery || t.name.toLowerCase().includes(searchQuery.toLowerCase()) || t.owner.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [tenants, searchQuery, filterStatus]);

  // Stats
  const totalTenants = tenants.length;
  const activeTenants = tenants.filter((t) => t.status === 'active').length;
  const totalOrders = tenants.reduce((sum, t) => sum + t.orders_today, 0);
  const totalRevenue = tenants.reduce((sum, t) => sum + t.revenue_today, 0);
  const mrr = tenants.filter((t) => t.status === 'active' || t.status === 'trial').reduce((sum, t) => sum + t.subscription_amount, 0);

  const statusConfig: Record<string, { label: string; class: string }> = {
    active: { label: 'Active', class: 'badge-success' },
    trial: { label: 'Trial', class: 'badge-warning' },
    suspended: { label: 'Suspended', class: 'badge-danger' },
    cancelled: { label: 'Cancelled', class: 'badge-neutral' },
  };

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-gradient-to-r from-surface-900 to-surface-800 text-white px-4 py-4 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg flex items-center gap-2">
              <Shield size={20} />
              SaaS Admin Panel
            </h1>
            <p className="text-xs text-white/60">Manage tenants, plans & billing</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs bg-white/20 px-3 py-1 rounded-full">
              Super Admin
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 space-y-4">
        {/* Tabs */}
        <div className="flex overflow-x-auto gap-2 scrollbar-hide">
          {[
            { key: 'overview' as const, label: 'Overview', icon: BarChart3 },
            { key: 'tenants' as const, label: `Tenants (${totalTenants})`, icon: Building2 },
            { key: 'plans' as const, label: 'Plans', icon: Crown },
            { key: 'billing' as const, label: 'Billing', icon: CreditCard },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={cn(
                'px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 whitespace-nowrap',
                activeTab === key ? 'bg-primary-600 text-white' : 'bg-white text-surface-600 border border-surface-200'
              )}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {/* ── Overview Tab ── */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                { label: 'Total Tenants', value: totalTenants, icon: Building2, color: 'bg-primary-500', change: 25 },
                { label: 'Active', value: activeTenants, icon: Check, color: 'bg-green-500', change: 20 },
                { label: 'Orders Today', value: totalOrders, icon: Activity, color: 'bg-blue-500', change: 12 },
                { label: 'Revenue Today', value: formatCurrency(totalRevenue), icon: DollarSign, color: 'bg-amber-500', change: 8 },
                { label: 'MRR', value: formatCurrency(mrr), icon: TrendingUp, color: 'bg-purple-500', change: 15 },
              ].map((stat) => (
                <div key={stat.label} className="bg-white rounded-xl p-4 border border-surface-100">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[10px] text-surface-500 uppercase font-medium">{stat.label}</p>
                      <p className="text-xl font-bold mt-1">{stat.value}</p>
                    </div>
                    <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-white', stat.color)}>
                      <stat.icon size={16} />
                    </div>
                  </div>
                  <p className="text-[10px] text-green-600 mt-1 flex items-center gap-0.5">
                    <ArrowUp size={10} /> {stat.change}% vs last month
                  </p>
                </div>
              ))}
            </div>

            {/* Recent Usage */}
            <div className="bg-white rounded-xl border border-surface-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-surface-100">
                <h3 className="font-semibold text-sm">Platform Usage (Last 5 Days)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-50 text-xs text-surface-500 uppercase">
                    <tr>
                      <th className="px-4 py-2 text-left">Date</th>
                      <th className="px-4 py-2 text-right">Tenants</th>
                      <th className="px-4 py-2 text-right">Orders</th>
                      <th className="px-4 py-2 text-right">Revenue</th>
                      <th className="px-4 py-2 text-right">New Signups</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-50">
                    {DEMO_USAGE.map((row) => (
                      <tr key={row.date} className="hover:bg-surface-50">
                        <td className="px-4 py-3 font-medium">{row.date}</td>
                        <td className="px-4 py-3 text-right">{row.tenants}</td>
                        <td className="px-4 py-3 text-right">{row.orders}</td>
                        <td className="px-4 py-3 text-right font-medium">{formatCurrency(row.revenue)}</td>
                        <td className="px-4 py-3 text-right">
                          {row.new_signups > 0 && <span className="badge-success text-[10px]">+{row.new_signups}</span>}
                          {row.new_signups === 0 && <span className="text-surface-400">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Alerts */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-900">1 Tenant Trial Expiring</p>
                <p className="text-xs text-amber-700">Curry House trial expires on Jan 31. Send a renewal reminder.</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Tenants Tab ── */}
        {activeTab === 'tenants' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={16} />
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search tenants..." className="input pl-9 py-2 text-sm" />
              </div>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input w-auto py-2 text-sm">
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            {filteredTenants.map((tenant) => {
              const plan = PLANS.find((p) => p.id === tenant.plan);
              const status = statusConfig[tenant.status];
              return (
                <div key={tenant.id} className="bg-white rounded-xl border border-surface-100 p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center shrink-0">
                      <Building2 size={20} className="text-primary-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">{tenant.name}</p>
                        <span className={cn('badge text-[10px] py-0.5', status?.class)}>{status?.label}</span>
                        <span className={cn('badge text-[10px] py-0.5', plan?.color)}>{plan?.name}</span>
                      </div>
                      <p className="text-xs text-surface-500 mt-0.5">{tenant.owner} • {tenant.email}</p>
                      <div className="flex items-center gap-4 mt-2 text-[10px] text-surface-400">
                        <span>{tenant.branches} branch{tenant.branches !== 1 ? 'es' : ''}</span>
                        <span>{tenant.staff} staff</span>
                        <span>{tenant.orders_today} orders today</span>
                        <span>{formatCurrency(tenant.revenue_today)} today</span>
                      </div>
                      {tenant.trial_ends && (
                        <p className="text-[10px] text-amber-600 mt-1 flex items-center gap-1">
                          <Clock size={10} /> Trial ends: {tenant.trial_ends}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setTenants((prev) => prev.map((t) =>
                            t.id === tenant.id
                              ? { ...t, status: t.status === 'active' ? 'suspended' : 'active' }
                              : t
                          ));
                          toast.success(tenant.status === 'active' ? 'Tenant suspended' : 'Tenant activated');
                        }}
                      >
                        {tenant.status === 'active' ? <ToggleRight size={28} className="text-primary-600" /> : <ToggleLeft size={28} className="text-surface-300" />}
                      </button>
                      <button onClick={() => setSelectedTenant(selectedTenant === tenant.id ? null : tenant.id)} className="btn-ghost p-2"><Eye size={14} /></button>
                    </div>
                  </div>

                  {selectedTenant === tenant.id && (
                    <div className="mt-4 pt-4 border-t border-surface-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="bg-surface-50 rounded-lg p-3">
                        <p className="text-[10px] text-surface-400 uppercase">Created</p>
                        <p className="text-sm font-medium mt-0.5">{tenant.created}</p>
                      </div>
                      <div className="bg-surface-50 rounded-lg p-3">
                        <p className="text-[10px] text-surface-400 uppercase">Subscription</p>
                        <p className="text-sm font-medium mt-0.5">{formatCurrency(tenant.subscription_amount)}/mo</p>
                      </div>
                      <div className="bg-surface-50 rounded-lg p-3">
                        <p className="text-[10px] text-surface-400 uppercase">Slug</p>
                        <p className="text-sm font-mono mt-0.5">{tenant.slug}</p>
                      </div>
                      <div className="bg-surface-50 rounded-lg p-3">
                        <p className="text-[10px] text-surface-400 uppercase">Phone</p>
                        <p className="text-sm font-medium mt-0.5">{tenant.phone}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Plans Tab ── */}
        {activeTab === 'plans' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PLANS.map((plan) => {
              const tenantCount = tenants.filter((t) => t.plan === plan.id).length;
              return (
                <div key={plan.id} className="bg-white rounded-xl border border-surface-100 p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <span className={cn('badge text-xs', plan.color)}>{plan.name}</span>
                    <span className="text-xs text-surface-400">{tenantCount} tenants</span>
                  </div>
                  <p className="text-2xl font-bold">{formatCurrency(plan.price)}<span className="text-sm font-normal text-surface-400">/mo</span></p>
                  <ul className="mt-4 space-y-2 flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="text-xs text-surface-600 flex items-start gap-2">
                        <Check size={12} className="text-green-500 mt-0.5 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button className="btn-outline w-full text-xs mt-4">Edit Plan</button>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Billing Tab ── */}
        {activeTab === 'billing' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="bg-white rounded-xl p-4 border border-surface-100">
                <p className="text-[10px] text-surface-500 uppercase font-medium">Monthly Recurring Revenue</p>
                <p className="text-2xl font-bold text-green-600 mt-1">{formatCurrency(mrr)}</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-surface-100">
                <p className="text-[10px] text-surface-500 uppercase font-medium">Annual Run Rate</p>
                <p className="text-2xl font-bold text-primary-600 mt-1">{formatCurrency(mrr * 12)}</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-surface-100">
                <p className="text-[10px] text-surface-500 uppercase font-medium">Avg Revenue/Tenant</p>
                <p className="text-2xl font-bold mt-1">{formatCurrency(Math.round(mrr / (activeTenants || 1)))}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-surface-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-surface-100">
                <h3 className="font-semibold text-sm">Recent Transactions</h3>
              </div>
              <div className="divide-y divide-surface-50">
                {tenants.filter((t) => t.subscription_amount > 0).map((t) => (
                  <div key={t.id} className="px-4 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{t.name}</p>
                      <p className="text-[10px] text-surface-400">{t.plan} plan • {t.created}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-green-600">{formatCurrency(t.subscription_amount)}</p>
                      <p className="text-[10px] text-surface-400">Monthly</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
