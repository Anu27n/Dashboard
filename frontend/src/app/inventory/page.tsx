'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Package, AlertTriangle, Plus, Search, Edit,
  TrendingDown, BarChart3, ArrowDown, ArrowUp,
} from 'lucide-react';
import { inventoryApi } from '@/lib/api';
import { cn, formatCurrency } from '@/lib/utils';

type InventoryTab = 'items' | 'low-stock' | 'logs';

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<InventoryTab>('items');
  const [search, setSearch] = useState('');
  const [showAdjustModal, setShowAdjustModal] = useState<any | null>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  // Fetch items
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['inventory', search],
    queryFn: async () => {
      const res = await inventoryApi.list({ search });
      return res.data?.data || res.data || [];
    },
    enabled: tab === 'items',
  });

  // Low stock
  const { data: lowStock = [] } = useQuery({
    queryKey: ['inventory-low-stock'],
    queryFn: async () => {
      const res = await inventoryApi.lowStock();
      return res.data || [];
    },
    enabled: tab === 'low-stock',
  });

  // Logs
  const { data: logs = [] } = useQuery({
    queryKey: ['inventory-logs'],
    queryFn: async () => {
      const res = await inventoryApi.logs('', { per_page: 50 });
      return res.data?.data || res.data || [];
    },
    enabled: tab === 'logs',
  });

  // Adjust stock
  const adjustMutation = useMutation({
    mutationFn: (data: { id: string; quantity: number; reason: string }) =>
      inventoryApi.adjustStock(data.id, { quantity: data.quantity, reason: data.reason }),
    onSuccess: () => {
      toast.success('Stock adjusted');
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setShowAdjustModal(null);
      setAdjustQty('');
      setAdjustReason('');
    },
    onError: () => toast.error('Failed to adjust stock'),
  });

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <Package size={20} className="text-primary-600" />
            Inventory
          </h1>
          <button className="btn-primary text-xs px-3 py-2">
            <Plus size={14} className="mr-1" /> Add Item
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-3 flex gap-1">
          {[
            { key: 'items' as const, label: 'All Items', icon: Package },
            { key: 'low-stock' as const, label: 'Low Stock', icon: AlertTriangle },
            { key: 'logs' as const, label: 'Activity', icon: BarChart3 },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5',
                tab === key ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-600'
              )}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {tab === 'items' && (
          <div className="mt-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={16} />
            <input
              type="text"
              placeholder="Search inventory..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9 py-2 text-sm"
            />
          </div>
        )}
      </header>

      <div className="max-w-4xl mx-auto p-4">
        {/* Items Tab */}
        {tab === 'items' && (
          <div className="space-y-2">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl h-16 animate-pulse" />
              ))
            ) : items.length === 0 ? (
              <div className="text-center py-16 text-surface-400">
                <Package size={48} strokeWidth={1} className="mx-auto mb-3 opacity-30" />
                <p>No inventory items</p>
              </div>
            ) : (
              items.map((item: any) => (
                <div key={item.id} className="bg-white rounded-xl p-4 border border-surface-100 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-surface-500">{item.category?.name} • {item.unit}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className={cn(
                        'font-bold text-sm',
                        item.current_stock <= item.reorder_level ? 'text-danger' : 'text-surface-800'
                      )}>
                        {item.current_stock} {item.unit}
                      </p>
                      {item.current_stock <= item.reorder_level && (
                        <span className="text-[10px] text-danger font-medium flex items-center gap-0.5">
                          <AlertTriangle size={10} /> Low
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => setShowAdjustModal(item)}
                      className="btn-ghost px-2 py-1"
                    >
                      <Edit size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Low Stock Tab */}
        {tab === 'low-stock' && (
          <div className="space-y-2">
            {lowStock.length === 0 ? (
              <div className="text-center py-16 text-surface-400">
                <AlertTriangle size={48} strokeWidth={1} className="mx-auto mb-3 opacity-30" />
                <p>All stock levels are healthy</p>
              </div>
            ) : (
              lowStock.map((item: any) => (
                <div key={item.id} className="bg-white rounded-xl p-4 border border-red-200 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-surface-500">Reorder at: {item.reorder_level} {item.unit}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-danger">{item.current_stock} {item.unit}</p>
                    <button
                      onClick={() => setShowAdjustModal(item)}
                      className="text-xs text-primary-600 font-medium mt-1"
                    >
                      Adjust Stock
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Logs Tab */}
        {tab === 'logs' && (
          <div className="space-y-2">
            {logs.length === 0 ? (
              <p className="text-center py-16 text-surface-400">No activity yet</p>
            ) : (
              logs.map((log: any) => (
                <div key={log.id} className="bg-white rounded-xl p-3 border border-surface-100 flex items-center gap-3">
                  <div className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                    log.quantity_change > 0 ? 'bg-green-100' : 'bg-red-100'
                  )}>
                    {log.quantity_change > 0 ? (
                      <ArrowUp size={14} className="text-green-600" />
                    ) : (
                      <ArrowDown size={14} className="text-red-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{log.item_name}</p>
                    <p className="text-xs text-surface-500">{log.reason} • {log.user_name}</p>
                  </div>
                  <span className={cn(
                    'text-sm font-bold',
                    log.quantity_change > 0 ? 'text-green-600' : 'text-red-600'
                  )}>
                    {log.quantity_change > 0 ? '+' : ''}{log.quantity_change}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Adjust Modal */}
      {showAdjustModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm safe-area-bottom">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between">
              <h2 className="font-bold">Adjust Stock</h2>
              <button onClick={() => setShowAdjustModal(null)} className="btn-ghost px-2">✕</button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm">
                <span className="font-medium">{showAdjustModal.name}</span>
                <span className="text-surface-500"> — Current: {showAdjustModal.current_stock} {showAdjustModal.unit}</span>
              </p>
              <div>
                <label className="text-sm font-medium mb-1 block">Adjustment (+/-)</label>
                <input
                  type="number"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  placeholder="e.g. 10 or -5"
                  className="input"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Reason</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Purchase, Wastage"
                  className="input"
                />
              </div>
              <button
                onClick={() =>
                  adjustMutation.mutate({
                    id: showAdjustModal.id,
                    quantity: parseFloat(adjustQty),
                    reason: adjustReason,
                  })
                }
                disabled={!adjustQty || !adjustReason || adjustMutation.isPending}
                className="btn-primary w-full py-3"
              >
                {adjustMutation.isPending ? 'Saving...' : 'Adjust Stock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
