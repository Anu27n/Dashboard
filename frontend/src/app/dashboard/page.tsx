'use client';

import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3, DollarSign, ShoppingBag, Users, TrendingUp,
  Clock, ChefHat, ArrowUp, ArrowDown, RefreshCw,
} from 'lucide-react';
import { reportApi, orderApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { formatCurrency, cn } from '@/lib/utils';

// Simple stat card
function StatCard({
  title, value, change, icon: Icon, color,
}: {
  title: string; value: string; change?: number; icon: any; color: string;
}) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-surface-100">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-surface-500 font-medium">{title}</p>
          <p className="text-xl font-bold mt-1">{value}</p>
          {change !== undefined && (
            <p className={cn('text-xs mt-1 flex items-center gap-0.5', change >= 0 ? 'text-success' : 'text-danger')}>
              {change >= 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
              {Math.abs(change)}% vs yesterday
            </p>
          )}
        </div>
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', color)}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
    </div>
  );
}

// Order status badge
function OrderRow({ order }: { order: any }) {
  const statusConfig: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    preparing: 'bg-blue-100 text-blue-800',
    ready: 'bg-green-100 text-green-800',
    completed: 'bg-surface-100 text-surface-600',
    cancelled: 'bg-red-100 text-red-800',
  };

  return (
    <div className="flex items-center justify-between py-3 border-b border-surface-50 last:border-0">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
          <ShoppingBag size={16} className="text-primary-600" />
        </div>
        <div>
          <p className="font-medium text-sm">#{order.order_number}</p>
          <p className="text-xs text-surface-500">
            {order.type?.replace('_', ' ')} • {order.items_count || 0} items
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-semibold text-sm">{formatCurrency(order.grand_total)}</p>
        <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium', statusConfig[order.status] || 'bg-surface-100')}>
          {order.status}
        </span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { activeBranchId } = useAuthStore();

  // Daily summary
  const { data: summary, isLoading, refetch } = useQuery({
    queryKey: ['dashboard-summary', activeBranchId],
    queryFn: async () => {
      const res = await reportApi.dailySummary(
        activeBranchId || '',
        new Date().toISOString().split('T')[0],
      );
      return res.data;
    },
    refetchInterval: 60_000, // Auto-refresh every minute
  });

  // Recent orders
  const { data: recentOrders = [] } = useQuery({
    queryKey: ['recent-orders', activeBranchId],
    queryFn: async () => {
      const res = await orderApi.list({ per_page: 10 });
      return res.data?.data || [];
    },
    refetchInterval: 15_000,
  });

  // Top selling
  const { data: topItems = [] } = useQuery({
    queryKey: ['top-selling', activeBranchId],
    queryFn: async () => {
      const res = await reportApi.topSelling(activeBranchId || '', '', '');
      return res.data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Header */}
      <header className="bg-white border-b border-surface-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-lg font-bold">Dashboard</h1>
          <p className="text-xs text-surface-500">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <button onClick={() => refetch()} className="btn-ghost px-3">
          <RefreshCw size={18} />
        </button>
      </header>

      <div className="p-4 space-y-4 max-w-7xl mx-auto">
        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            title="Today's Revenue"
            value={formatCurrency(summary?.total_revenue || 0)}
            change={summary?.revenue_change}
            icon={DollarSign}
            color="bg-primary-500"
          />
          <StatCard
            title="Total Orders"
            value={String(summary?.total_orders || 0)}
            change={summary?.orders_change}
            icon={ShoppingBag}
            color="bg-accent-500"
          />
          <StatCard
            title="Avg Order Value"
            value={formatCurrency(summary?.avg_order_value || 0)}
            icon={TrendingUp}
            color="bg-success"
          />
          <StatCard
            title="Customers Served"
            value={String(summary?.customers_served || 0)}
            icon={Users}
            color="bg-warning"
          />
        </div>

        {/* Bottom Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent Orders */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-100 flex items-center justify-between">
              <h2 className="font-semibold text-sm">Recent Orders</h2>
              <a href="/orders" className="text-xs text-primary-600 font-medium">View All</a>
            </div>
            <div className="px-4 py-2 max-h-[400px] overflow-y-auto">
              {recentOrders.length === 0 ? (
                <p className="text-surface-400 text-sm text-center py-8">No orders yet today</p>
              ) : (
                recentOrders.map((order: any) => <OrderRow key={order.id} order={order} />)
              )}
            </div>
          </div>

          {/* Top Selling */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-100">
              <h2 className="font-semibold text-sm">Top Selling Items</h2>
            </div>
            <div className="px-4 py-2">
              {topItems.length === 0 ? (
                <p className="text-surface-400 text-sm text-center py-8">No data yet</p>
              ) : (
                topItems.map((item: any, i: number) => (
                  <div key={item.id || i} className="flex items-center justify-between py-3 border-b border-surface-50 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center font-bold">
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
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-surface-100 p-4">
          <h2 className="font-semibold text-sm mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'New Order', href: '/pos', icon: ShoppingBag, color: 'bg-primary-50 text-primary-600' },
              { label: 'Kitchen View', href: '/kds', icon: ChefHat, color: 'bg-orange-50 text-orange-600' },
              { label: 'Reports', href: '/reports', icon: BarChart3, color: 'bg-purple-50 text-purple-600' },
              { label: 'Open Orders', href: '/orders', icon: Clock, color: 'bg-blue-50 text-blue-600' },
            ].map((action) => (
              <a
                key={action.label}
                href={action.href}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-surface-100 hover:border-primary-200 hover:bg-primary-50/30 transition-all"
              >
                <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', action.color)}>
                  <action.icon size={20} />
                </div>
                <span className="text-xs font-medium text-surface-700">{action.label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
