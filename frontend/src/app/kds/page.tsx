'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ChefHat, Clock, CheckCircle2, AlertTriangle,
  Volume2, VolumeX, RefreshCw, Filter,
} from 'lucide-react';
import { kdsApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { cn, timeSince, getStatusColor } from '@/lib/utils';

type KdsOrder = {
  id: string;
  order_number: string;
  type: string;
  table_number?: string;
  status: string;
  items: KdsItem[];
  created_at: string;
  elapsed_seconds: number;
};

type KdsItem = {
  id: string;
  name: string;
  quantity: number;
  variant_name?: string;
  modifiers: string[];
  notes?: string;
  status: 'pending' | 'preparing' | 'ready';
};

const URGENCY_THRESHOLDS = {
  normal: 5 * 60,   // 5 min
  warning: 10 * 60, // 10 min
  urgent: 15 * 60,  // 15 min
};

function getUrgency(seconds: number) {
  if (seconds >= URGENCY_THRESHOLDS.urgent) return 'urgent';
  if (seconds >= URGENCY_THRESHOLDS.warning) return 'warning';
  return 'normal';
}

function KdsCard({ order, onBump, onItemReady }: {
  order: KdsOrder;
  onBump: (id: string) => void;
  onItemReady: (orderId: string, itemId: string) => void;
}) {
  const [elapsed, setElapsed] = useState(order.elapsed_seconds || 0);
  const urgency = getUrgency(elapsed);

  // Live timer
  useEffect(() => {
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatElapsed = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const allReady = order.items.every((i) => i.status === 'ready');

  return (
    <div
      className={cn(
        'kds-card flex flex-col',
        urgency === 'urgent' && 'kds-card-urgent',
        urgency === 'warning' && 'kds-card-warning'
      )}
    >
      {/* Card Header */}
      <div
        className={cn(
          'px-3 py-2 flex items-center justify-between rounded-t-xl',
          urgency === 'urgent' ? 'bg-red-600 text-white' :
            urgency === 'warning' ? 'bg-amber-500 text-white' :
              'bg-primary-600 text-white'
        )}
      >
        <div className="flex items-center gap-2">
          <span className="font-bold text-sm">#{order.order_number}</span>
          <span className="text-xs opacity-80 uppercase">
            {order.type?.replace('_', ' ')}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Clock size={14} />
          <span className="text-sm font-mono font-bold">{formatElapsed(elapsed)}</span>
        </div>
      </div>

      {order.table_number && (
        <div className="bg-surface-100 px-3 py-1 text-xs font-medium text-surface-600">
          Table: {order.table_number}
        </div>
      )}

      {/* Items */}
      <div className="flex-1 p-3 space-y-2 overflow-y-auto">
        {order.items.map((item) => (
          <div
            key={item.id}
            onClick={() => item.status !== 'ready' && onItemReady(order.id, item.id)}
            className={cn(
              'flex items-start gap-2 p-2 rounded-lg cursor-pointer transition-all',
              item.status === 'ready'
                ? 'bg-green-50 line-through opacity-60'
                : 'bg-surface-50 hover:bg-surface-100 active:scale-[0.98]'
            )}
          >
            <span className="font-bold text-sm text-primary-600 shrink-0 w-6 text-right">
              {item.quantity}×
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{item.name}</p>
              {item.variant_name && (
                <p className="text-xs text-surface-500">{item.variant_name}</p>
              )}
              {item.modifiers.length > 0 && (
                <p className="text-xs text-blue-600">+ {item.modifiers.join(', ')}</p>
              )}
              {item.notes && (
                <p className="text-xs text-amber-600 italic mt-0.5">📝 {item.notes}</p>
              )}
            </div>
            {item.status === 'ready' && (
              <CheckCircle2 size={16} className="text-green-500 shrink-0" />
            )}
          </div>
        ))}
      </div>

      {/* Bump Bar */}
      <div className="p-2 border-t border-surface-100 shrink-0">
        <button
          onClick={() => onBump(order.id)}
          className={cn(
            'w-full py-3 rounded-xl text-sm font-bold transition-all active:scale-[0.97]',
            allReady
              ? 'bg-green-500 text-white shadow-lg shadow-green-200'
              : 'bg-surface-100 text-surface-600'
          )}
        >
          {allReady ? '✓ BUMP ORDER' : `${order.items.filter(i => i.status === 'ready').length}/${order.items.length} Ready`}
        </button>
      </div>
    </div>
  );
}

export default function KDSPage() {
  const queryClient = useQueryClient();
  const { activeBranchId } = useAuthStore();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [filter, setFilter] = useState<'all' | 'dine_in' | 'takeaway' | 'delivery'>('all');
  const notificationSound = useRef<HTMLAudioElement | null>(null);

  // Load notification sound
  useEffect(() => {
    notificationSound.current = new Audio('/notification.mp3');
  }, []);

  // Fetch KDS orders
  const { data: orders = [], isLoading, refetch } = useQuery<KdsOrder[]>({
    queryKey: ['kds-orders', activeBranchId, filter],
    queryFn: async () => {
      const params: any = {};
      if (filter !== 'all') params.type = filter;
      const res = await kdsApi.getTokens(activeBranchId || '', filter !== 'all' ? filter : undefined);
      return res.data || [];
    },
    refetchInterval: 5_000, // Poll every 5s
  });

  // Bump order (mark ready/completed)
  const bumpMutation = useMutation({
    mutationFn: (orderId: string) => kdsApi.updateStatus(orderId, 'ready'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kds-orders'] });
      toast.success('Order bumped!');
    },
    onError: () => toast.error('Failed to bump order'),
  });

  // Mark item ready
  const itemReadyMutation = useMutation({
    mutationFn: ({ orderId, itemId }: { orderId: string; itemId: string }) =>
      kdsApi.markItemReady(orderId, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kds-orders'] });
    },
  });

  const handleBump = useCallback((orderId: string) => bumpMutation.mutate(orderId), [bumpMutation]);
  const handleItemReady = useCallback(
    (orderId: string, itemId: string) => itemReadyMutation.mutate({ orderId, itemId }),
    [itemReadyMutation]
  );

  // Play sound on new orders
  const prevOrderCount = useRef(orders.length);
  useEffect(() => {
    if (orders.length > prevOrderCount.current && soundEnabled && notificationSound.current) {
      notificationSound.current.play().catch(() => {});
    }
    prevOrderCount.current = orders.length;
  }, [orders.length, soundEnabled]);

  const filteredOrders = orders;

  return (
    <div className="h-screen flex flex-col bg-surface-900">
      {/* KDS Header */}
      <header className="bg-surface-800 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <ChefHat size={24} className="text-white" />
          <h1 className="text-white font-bold text-lg">Kitchen Display</h1>
          <span className="badge-warning text-xs">
            {filteredOrders.length} active
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Filter */}
          <div className="flex bg-surface-700 rounded-lg overflow-hidden">
            {(['all', 'dine_in', 'takeaway', 'delivery'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium transition-colors',
                  filter === f ? 'bg-primary-600 text-white' : 'text-surface-400 hover:text-white'
                )}
              >
                {f === 'all' ? 'All' : f.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Sound toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="w-9 h-9 rounded-lg bg-surface-700 flex items-center justify-center text-surface-400 hover:text-white"
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>

          {/* Refresh */}
          <button
            onClick={() => refetch()}
            className="w-9 h-9 rounded-lg bg-surface-700 flex items-center justify-center text-surface-400 hover:text-white"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </header>

      {/* KDS Grid */}
      <div className="flex-1 overflow-x-auto p-4">
        {isLoading ? (
          <div className="flex gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="kds-card w-[300px] h-[400px] animate-pulse bg-surface-800 shrink-0" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-surface-500">
              <ChefHat size={64} strokeWidth={1} className="mx-auto mb-4 opacity-30" />
              <p className="text-xl font-medium">All caught up!</p>
              <p className="text-sm mt-1">No pending orders in the kitchen</p>
            </div>
          </div>
        ) : (
          <div className="flex gap-4 h-full">
            {filteredOrders.map((order) => (
              <div key={order.id} className="w-[300px] shrink-0">
                <KdsCard
                  order={order}
                  onBump={handleBump}
                  onItemReady={handleItemReady}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
