'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { LayoutGrid, Users, Plus, ArrowRightLeft, Merge } from 'lucide-react';
import { tableApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { cn, formatCurrency } from '@/lib/utils';

type Floor = {
  id: string;
  name: string;
  tables: TableItem[];
};

type TableItem = {
  id: string;
  table_number: string;
  capacity: number;
  status: 'free' | 'occupied' | 'reserved' | 'dirty';
  current_order?: {
    id: string;
    order_number: string;
    grand_total: number;
    elapsed_minutes: number;
    covers: number;
  };
};

export default function TablesPage() {
  const queryClient = useQueryClient();
  const { activeBranchId } = useAuthStore();
  const [selectedFloor, setSelectedFloor] = useState<string | null>(null);
  const [selectedTable, setSelectedTable] = useState<TableItem | null>(null);

  // Fetch floor layout
  const { data: floors = [], isLoading } = useQuery<Floor[]>({
    queryKey: ['floors', activeBranchId],
    queryFn: async () => {
      const res = await tableApi.getLayout(activeBranchId || '');
      return res.data || [];
    },
    refetchInterval: 10_000,
  });

  // Set default floor
  if (floors.length > 0 && !selectedFloor) {
    setSelectedFloor(floors[0].id);
  }

  const currentFloor = floors.find((f) => f.id === selectedFloor);
  const tables = currentFloor?.tables || [];

  // Status summary  
  const { data: summary } = useQuery({
    queryKey: ['table-summary', activeBranchId],
    queryFn: async () => {
      const res = await tableApi.statusSummary(activeBranchId || '');
      return res.data;
    },
    refetchInterval: 10_000,
  });

  const statusColors: Record<string, string> = {
    free: 'table-free',
    occupied: 'table-occupied',
    reserved: 'table-reserved',
    dirty: 'table-dirty',
  };

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Header */}
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <LayoutGrid size={20} className="text-primary-600" />
            <h1 className="font-bold text-lg">Table Management</h1>
          </div>
        </div>

        {/* Summary chips */}
        {summary && (
          <div className="flex gap-2 mt-2">
            <span className="text-xs px-3 py-1 rounded-full bg-green-100 text-green-700 font-medium">
              {summary.free || 0} Free
            </span>
            <span className="text-xs px-3 py-1 rounded-full bg-red-100 text-red-700 font-medium">
              {summary.occupied || 0} Occupied
            </span>
            <span className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
              {summary.reserved || 0} Reserved
            </span>
          </div>
        )}
      </header>

      {/* Floor Tabs */}
      <div className="bg-white border-b border-surface-100 px-4 py-2 flex gap-2 overflow-x-auto">
        {floors.map((floor) => (
          <button
            key={floor.id}
            onClick={() => setSelectedFloor(floor.id)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap',
              selectedFloor === floor.id
                ? 'bg-primary-600 text-white'
                : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
            )}
          >
            {floor.name}
          </button>
        ))}
      </div>

      {/* Table Grid */}
      <div className="p-4">
        {isLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-square bg-surface-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : tables.length === 0 ? (
          <div className="text-center text-surface-400 py-16">
            <LayoutGrid size={48} strokeWidth={1} className="mx-auto mb-3 opacity-30" />
            <p>No tables on this floor</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {tables.map((table) => (
              <button
                key={table.id}
                onClick={() => setSelectedTable(table)}
                className={cn(
                  'aspect-square rounded-xl border-2 flex flex-col items-center justify-center p-2 transition-all active:scale-95',
                  statusColors[table.status] || 'bg-surface-100 border-surface-200'
                )}
              >
                <span className="text-lg font-bold">{table.table_number}</span>
                <span className="text-[10px] opacity-70 flex items-center gap-0.5">
                  <Users size={10} /> {table.capacity}
                </span>
                {table.current_order && (
                  <>
                    <span className="text-xs font-semibold mt-1">
                      {formatCurrency(table.current_order.grand_total)}
                    </span>
                    <span className="text-[10px] opacity-60">
                      {table.current_order.elapsed_minutes}m
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Table Detail Modal */}
      {selectedTable && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md safe-area-bottom">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between">
              <h2 className="font-bold text-lg">Table {selectedTable.table_number}</h2>
              <button onClick={() => setSelectedTable(null)} className="btn-ghost px-2">✕</button>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Status</span>
                <span className="font-medium capitalize">{selectedTable.status}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Capacity</span>
                <span className="font-medium">{selectedTable.capacity} seats</span>
              </div>
              {selectedTable.current_order && (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">Order</span>
                    <span className="font-medium">#{selectedTable.current_order.order_number}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-500">Amount</span>
                    <span className="font-bold text-primary-600">
                      {formatCurrency(selectedTable.current_order.grand_total)}
                    </span>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-2 pt-3">
                {selectedTable.status === 'free' ? (
                  <a href={`/pos?table=${selectedTable.id}`} className="btn-primary text-sm py-2.5 col-span-2 text-center">
                    <Plus size={16} className="mr-1" /> New Order
                  </a>
                ) : (
                  <>
                    <a href={`/pos?order=${selectedTable.current_order?.id}`} className="btn-primary text-sm py-2.5 text-center">
                      View Order
                    </a>
                    <button className="btn-outline text-sm py-2.5">
                      <ArrowRightLeft size={14} className="mr-1" /> Transfer
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
