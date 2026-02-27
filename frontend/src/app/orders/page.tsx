'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ShoppingBag, Clock, CheckCircle2, XCircle,
  Search, Filter, ChevronDown, Eye,
} from 'lucide-react';
import { orderApi } from '@/lib/api';
import { cn, formatCurrency, formatTime, formatDate } from '@/lib/utils';

type OrderStatus = 'all' | 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export default function OrdersPage() {
  const [status, setStatus] = useState<OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['orders', status, search, page],
    queryFn: async () => {
      const params: any = { page, per_page: 20 };
      if (status !== 'all') params.status = status;
      if (search) params.search = search;
      const res = await orderApi.list(params);
      return res.data;
    },
  });

  const orders = data?.data || [];
  const totalPages = data?.last_page || 1;

  const statusIcon = (s: string) => {
    switch (s) {
      case 'pending': return <Clock size={14} className="text-yellow-500" />;
      case 'preparing': return <Clock size={14} className="text-blue-500 animate-pulse" />;
      case 'ready': return <CheckCircle2 size={14} className="text-green-500" />;
      case 'completed': return <CheckCircle2 size={14} className="text-surface-400" />;
      case 'cancelled': return <XCircle size={14} className="text-red-500" />;
      default: return null;
    }
  };

  const statusBadge = (s: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      preparing: 'bg-blue-100 text-blue-800',
      ready: 'bg-green-100 text-green-800',
      completed: 'bg-surface-100 text-surface-600',
      cancelled: 'bg-red-100 text-red-800',
    };
    return (
      <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-medium capitalize', colors[s] || 'bg-surface-100')}>
        {s}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <h1 className="font-bold text-lg flex items-center gap-2">
          <ShoppingBag size={20} className="text-primary-600" />
          Orders
        </h1>

        {/* Filters */}
        <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {['all', 'pending', 'preparing', 'ready', 'completed', 'cancelled'].map((s) => (
            <button
              key={s}
              onClick={() => { setStatus(s as OrderStatus); setPage(1); }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap',
                status === s ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-600'
              )}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="mt-2 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={16} />
          <input
            type="text"
            placeholder="Search by order number..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input pl-9 py-2 text-sm"
          />
        </div>
      </header>

      <div className="max-w-3xl mx-auto p-4 space-y-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl h-20 animate-pulse" />
          ))
        ) : orders.length === 0 ? (
          <div className="text-center text-surface-400 py-16">
            <ShoppingBag size={48} strokeWidth={1} className="mx-auto mb-3 opacity-30" />
            <p>No orders found</p>
          </div>
        ) : (
          orders.map((order: any) => (
            <button
              key={order.id}
              onClick={() => setSelectedOrder(order)}
              className="w-full bg-white rounded-xl p-4 border border-surface-100 hover:border-primary-200 transition-all text-left"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                    {statusIcon(order.status)}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">#{order.order_number}</p>
                    <p className="text-xs text-surface-500">
                      {order.type?.replace('_', ' ')} • {formatTime(order.created_at)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm">{formatCurrency(order.grand_total)}</p>
                  {statusBadge(order.status)}
                </div>
              </div>
              {order.table_number && (
                <p className="text-xs text-surface-400 mt-2">Table: {order.table_number}</p>
              )}
            </button>
          ))
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 py-4">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="btn-ghost text-sm px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-surface-500 py-1.5">
              {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="btn-ghost text-sm px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg max-h-[85vh] flex flex-col safe-area-bottom">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between shrink-0">
              <h2 className="font-bold text-lg">Order #{selectedOrder.order_number}</h2>
              <button onClick={() => setSelectedOrder(null)} className="btn-ghost px-2">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Status</span>
                {statusBadge(selectedOrder.status)}
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Type</span>
                <span className="capitalize">{selectedOrder.type?.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Date</span>
                <span>{formatDate(selectedOrder.created_at)} {formatTime(selectedOrder.created_at)}</span>
              </div>

              {/* Items */}
              <div className="border-t border-surface-100 pt-3 space-y-2">
                <h3 className="text-sm font-semibold">Items</h3>
                {(selectedOrder.items || []).map((item: any) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.quantity}× {item.menu_item?.name || item.name}</span>
                    <span className="font-medium">{formatCurrency(item.total)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-surface-100 pt-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>{formatCurrency(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.discount_amount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(selectedOrder.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span>Tax</span>
                  <span>{formatCurrency(selectedOrder.tax_amount)}</span>
                </div>
                <div className="flex justify-between text-base font-bold pt-1 border-t border-surface-100">
                  <span>Grand Total</span>
                  <span className="text-primary-600">{formatCurrency(selectedOrder.grand_total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
