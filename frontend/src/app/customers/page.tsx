'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Users, Search, Phone, Plus, History,
  Wallet, Star, ShoppingBag,
} from 'lucide-react';
import { customerApi, orderApi } from '@/lib/api';
import { cn, formatCurrency } from '@/lib/utils';

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });

  // Fetch customers
  const { data: customers = [], isLoading, refetch } = useQuery({
    queryKey: ['customers', search],
    queryFn: async () => {
      if (search.length >= 3) {
        const res = await customerApi.lookup(search);
        return res.data ? [res.data] : [];
      }
      const res = await customerApi.list({ search });
      return res.data?.data || res.data || [];
    },
  });

  // Create customer
  const createMutation = useMutation({
    mutationFn: (data: any) => customerApi.create(data),
    onSuccess: () => {
      toast.success('Customer added!');
      setShowAddModal(false);
      setNewCustomer({ name: '', phone: '', email: '' });
      refetch();
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to add customer'),
  });

  // Order history for selected customer
  const { data: orderHistory = [] } = useQuery({
    queryKey: ['customer-orders', selectedCustomer?.id],
    queryFn: async () => {
      const res = await customerApi.orderHistory(selectedCustomer.id);
      return res.data || [];
    },
    enabled: !!selectedCustomer?.id,
  });

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <Users size={20} className="text-primary-600" />
            Customers
          </h1>
          <button onClick={() => setShowAddModal(true)} className="btn-primary text-xs px-3 py-2">
            <Plus size={14} className="mr-1" /> Add
          </button>
        </div>

        <div className="mt-3 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={16} />
          <input
            type="text"
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9 py-2 text-sm"
          />
        </div>
      </header>

      <div className="max-w-3xl mx-auto p-4 space-y-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl h-16 animate-pulse" />
          ))
        ) : customers.length === 0 ? (
          <div className="text-center py-16 text-surface-400">
            <Users size={48} strokeWidth={1} className="mx-auto mb-3 opacity-30" />
            <p>{search ? 'No customers found' : 'No customers yet'}</p>
          </div>
        ) : (
          customers.map((customer: any) => (
            <button
              key={customer.id}
              onClick={() => setSelectedCustomer(customer)}
              className="w-full bg-white rounded-xl p-4 border border-surface-100 hover:border-primary-200 transition-all text-left"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                    <span className="text-primary-700 font-bold text-sm">
                      {customer.name?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-sm">{customer.name}</p>
                    <p className="text-xs text-surface-500 flex items-center gap-1">
                      <Phone size={10} /> {customer.phone}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-surface-500">{customer.total_orders || 0} orders</p>
                  <p className="text-sm font-semibold">{formatCurrency(customer.total_spent || 0)}</p>
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg max-h-[85vh] flex flex-col safe-area-bottom">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between shrink-0">
              <h2 className="font-bold text-lg">{selectedCustomer.name}</h2>
              <button onClick={() => setSelectedCustomer(null)} className="btn-ghost px-2">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-surface-50 rounded-xl p-3 text-center">
                  <ShoppingBag size={16} className="mx-auto text-primary-600 mb-1" />
                  <p className="font-bold">{selectedCustomer.total_orders || 0}</p>
                  <p className="text-[10px] text-surface-500">Orders</p>
                </div>
                <div className="bg-surface-50 rounded-xl p-3 text-center">
                  <Wallet size={16} className="mx-auto text-green-600 mb-1" />
                  <p className="font-bold">{formatCurrency(selectedCustomer.wallet_balance || 0)}</p>
                  <p className="text-[10px] text-surface-500">Wallet</p>
                </div>
                <div className="bg-surface-50 rounded-xl p-3 text-center">
                  <Star size={16} className="mx-auto text-amber-500 mb-1" />
                  <p className="font-bold">{selectedCustomer.loyalty_points || 0}</p>
                  <p className="text-[10px] text-surface-500">Points</p>
                </div>
                <div className="bg-surface-50 rounded-xl p-3 text-center">
                  <Phone size={16} className="mx-auto text-surface-600 mb-1" />
                  <p className="font-bold text-sm">{selectedCustomer.phone}</p>
                  <p className="text-[10px] text-surface-500">Phone</p>
                </div>
              </div>

              {/* Order History */}
              <div>
                <h3 className="font-semibold text-sm mb-2 flex items-center gap-1">
                  <History size={14} /> Order History
                </h3>
                {orderHistory.length === 0 ? (
                  <p className="text-center text-surface-400 text-sm py-4">No orders yet</p>
                ) : (
                  <div className="space-y-2">
                    {orderHistory.map((order: any) => (
                      <div key={order.id} className="bg-surface-50 rounded-lg p-3 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">#{order.order_number}</p>
                          <p className="text-xs text-surface-500">{order.created_at}</p>
                        </div>
                        <p className="font-semibold text-sm">{formatCurrency(order.grand_total)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm safe-area-bottom">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between">
              <h2 className="font-bold">New Customer</h2>
              <button onClick={() => setShowAddModal(false)} className="btn-ghost px-2">✕</button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate(newCustomer);
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="text-sm font-medium mb-1 block">Name *</label>
                <input
                  type="text"
                  required
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Phone *</label>
                <input
                  type="tel"
                  required
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  placeholder="10-digit phone number"
                  className="input"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Email</label>
                <input
                  type="email"
                  value={newCustomer.email}
                  onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                  className="input"
                />
              </div>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="btn-primary w-full py-3"
              >
                {createMutation.isPending ? 'Saving...' : 'Add Customer'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
