'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3, DollarSign, TrendingUp, Calendar,
  Download, ChefHat, CreditCard, Receipt,
} from 'lucide-react';
import { reportApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { formatCurrency, cn } from '@/lib/utils';

type ReportTab = 'sales' | 'items' | 'payments' | 'tax';

export default function ReportsPage() {
  const { activeBranchId } = useAuthStore();
  const [tab, setTab] = useState<ReportTab>('sales');
  const [dateRange, setDateRange] = useState({
    from: new Date().toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0],
  });

  // Sales report
  const { data: salesData, isLoading: salesLoading } = useQuery({
    queryKey: ['report-sales', dateRange],
    queryFn: async () => {
      const res = await reportApi.sales(activeBranchId || '', dateRange.from, dateRange.to);
      return res.data;
    },
    enabled: tab === 'sales',
  });

  // Top items
  const { data: topItems = [], isLoading: itemsLoading } = useQuery({
    queryKey: ['report-items', dateRange],
    queryFn: async () => {
      const res = await reportApi.topSelling(activeBranchId || '', dateRange.from, dateRange.to);
      return res.data || [];
    },
    enabled: tab === 'items',
  });

  // Payment breakdown
  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ['report-payments', dateRange],
    queryFn: async () => {
      const res = await reportApi.payments(activeBranchId || '', dateRange.from, dateRange.to);
      return res.data;
    },
    enabled: tab === 'payments',
  });

  // Tax summary
  const { data: taxData, isLoading: taxLoading } = useQuery({
    queryKey: ['report-tax', dateRange],
    queryFn: async () => {
      const res = await reportApi.taxSummary(activeBranchId || '', dateRange.from, dateRange.to);
      return res.data;
    },
    enabled: tab === 'tax',
  });

  const tabs = [
    { key: 'sales' as const, label: 'Sales', icon: TrendingUp },
    { key: 'items' as const, label: 'Top Items', icon: ChefHat },
    { key: 'payments' as const, label: 'Payments', icon: CreditCard },
    { key: 'tax' as const, label: 'Tax', icon: Receipt },
  ];

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <BarChart3 size={20} className="text-primary-600" />
            Reports
          </h1>
          <button className="btn-outline text-xs px-3 py-2">
            <Download size={14} className="mr-1" /> Export
          </button>
        </div>

        {/* Date Range */}
        <div className="mt-3 flex gap-2 items-center">
          <Calendar size={14} className="text-surface-400" />
          <input
            type="date"
            value={dateRange.from}
            onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
            className="input py-1.5 text-xs"
          />
          <span className="text-surface-400 text-xs">to</span>
          <input
            type="date"
            value={dateRange.to}
            onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
            className="input py-1.5 text-xs"
          />
        </div>

        {/* Tabs */}
        <div className="mt-3 flex gap-1 overflow-x-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap',
                tab === key ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-600'
              )}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4">
        {/* Sales Tab */}
        {tab === 'sales' && (
          <div className="space-y-4">
            {salesLoading ? (
              <div className="grid grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((i) => <div key={i} className="bg-white rounded-xl h-24 animate-pulse" />)}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-xl p-4 border border-surface-100">
                    <p className="text-xs text-surface-500">Total Revenue</p>
                    <p className="text-2xl font-bold mt-1">{formatCurrency(salesData?.total_revenue || 0)}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-surface-100">
                    <p className="text-xs text-surface-500">Total Orders</p>
                    <p className="text-2xl font-bold mt-1">{salesData?.total_orders || 0}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-surface-100">
                    <p className="text-xs text-surface-500">Avg Order Value</p>
                    <p className="text-2xl font-bold mt-1">{formatCurrency(salesData?.avg_order_value || 0)}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-surface-100">
                    <p className="text-xs text-surface-500">Total Discount</p>
                    <p className="text-2xl font-bold mt-1">{formatCurrency(salesData?.total_discount || 0)}</p>
                  </div>
                </div>

                {/* Sales by type */}
                {salesData?.by_type && (
                  <div className="bg-white rounded-xl p-4 border border-surface-100">
                    <h3 className="font-semibold text-sm mb-3">By Order Type</h3>
                    <div className="space-y-2">
                      {Object.entries(salesData.by_type).map(([type, data]: [string, any]) => (
                        <div key={type} className="flex items-center justify-between">
                          <span className="text-sm capitalize">{type.replace('_', ' ')}</span>
                          <div className="text-right">
                            <span className="text-sm font-semibold">{formatCurrency(data.revenue)}</span>
                            <span className="text-xs text-surface-400 ml-2">({data.count} orders)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Top Items Tab */}
        {tab === 'items' && (
          <div className="bg-white rounded-xl border border-surface-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-100">
              <h3 className="font-semibold text-sm">Top Selling Items</h3>
            </div>
            <div className="divide-y divide-surface-50">
              {itemsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse bg-surface-50" />
                ))
              ) : topItems.length === 0 ? (
                <p className="text-center text-surface-400 py-8 text-sm">No data for this period</p>
              ) : (
                topItems.map((item: any, i: number) => (
                  <div key={item.id || i} className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold',
                        i < 3 ? 'bg-primary-100 text-primary-700' : 'bg-surface-100 text-surface-500'
                      )}>
                        {i + 1}
                      </span>
                      <span className="text-sm font-medium">{item.name}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{item.quantity_sold} sold</p>
                      <p className="text-xs text-surface-500">{formatCurrency(item.revenue)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Payments Tab */}
        {tab === 'payments' && (
          <div className="space-y-4">
            {paymentsLoading ? (
              <div className="bg-white rounded-xl h-48 animate-pulse" />
            ) : (
              <div className="bg-white rounded-xl p-4 border border-surface-100">
                <h3 className="font-semibold text-sm mb-3">Payment Breakdown</h3>
                <div className="space-y-3">
                  {payments?.methods?.map((method: any) => (
                    <div key={method.method} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CreditCard size={16} className="text-surface-400" />
                        <span className="text-sm capitalize">{method.method}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">{formatCurrency(method.total)}</p>
                        <p className="text-xs text-surface-400">{method.count} transactions</p>
                      </div>
                    </div>
                  )) || (
                    <p className="text-center text-surface-400 text-sm">No payment data</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tax Tab */}
        {tab === 'tax' && (
          <div className="space-y-4">
            {taxLoading ? (
              <div className="bg-white rounded-xl h-48 animate-pulse" />
            ) : (
              <div className="bg-white rounded-xl p-4 border border-surface-100">
                <h3 className="font-semibold text-sm mb-3">Tax Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">Total Taxable Amount</span>
                    <span className="font-semibold">{formatCurrency(taxData?.taxable_amount || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">CGST</span>
                    <span className="font-semibold">{formatCurrency(taxData?.cgst || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">SGST</span>
                    <span className="font-semibold">{formatCurrency(taxData?.sgst || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm border-t border-surface-100 pt-2 font-bold">
                    <span>Total Tax</span>
                    <span className="text-primary-600">{formatCurrency(taxData?.total_tax || 0)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
