'use client';

import { useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Users, Plus, Search, Edit3, Trash2, X, Shield,
  Key, Clock, Eye, EyeOff, Save, UserPlus,
  ToggleLeft, ToggleRight, Mail, Phone, Lock,
  Activity, History, ChevronDown, UserCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Roles & permissions
const ROLES = [
  { id: 'owner', name: 'Owner', color: 'bg-purple-100 text-purple-700', description: 'Full system access' },
  { id: 'manager', name: 'Manager', color: 'bg-blue-100 text-blue-700', description: 'Manage staff, reports, settings' },
  { id: 'cashier', name: 'Cashier', color: 'bg-green-100 text-green-700', description: 'POS, orders, payments' },
  { id: 'waiter', name: 'Waiter', color: 'bg-amber-100 text-amber-700', description: 'Take orders, tables' },
  { id: 'kitchen', name: 'Kitchen', color: 'bg-red-100 text-red-700', description: 'KDS access only' },
  { id: 'accountant', name: 'Accountant', color: 'bg-teal-100 text-teal-700', description: 'Reports & payments' },
];

const ALL_PERMISSIONS = {
  'POS & Orders': [
    'pos.access', 'pos.create_order', 'pos.modify_order', 'pos.cancel_order',
    'pos.apply_discount', 'pos.hold_order', 'pos.split_bill', 'pos.merge_bill',
  ],
  'Payments': [
    'payment.collect', 'payment.refund', 'payment.void', 'payment.view_reports',
  ],
  'Menu': [
    'menu.view', 'menu.create', 'menu.edit', 'menu.delete', 'menu.toggle_availability',
  ],
  'Tables': [
    'table.view', 'table.manage', 'table.merge', 'table.transfer',
  ],
  'Inventory': [
    'inventory.view', 'inventory.adjust', 'inventory.purchase', 'inventory.wastage',
  ],
  'Reports': [
    'reports.sales', 'reports.inventory', 'reports.staff', 'reports.export',
  ],
  'Settings': [
    'settings.general', 'settings.payment', 'settings.tax', 'settings.printer',
  ],
  'Staff': [
    'staff.view', 'staff.create', 'staff.edit', 'staff.delete',
  ],
};

const ROLE_PERMISSIONS: Record<string, string[]> = {
  owner: Object.values(ALL_PERMISSIONS).flat(),
  manager: [
    'pos.access', 'pos.create_order', 'pos.modify_order', 'pos.cancel_order',
    'pos.apply_discount', 'pos.hold_order', 'pos.split_bill', 'pos.merge_bill',
    'payment.collect', 'payment.refund', 'payment.view_reports',
    'menu.view', 'menu.create', 'menu.edit', 'menu.toggle_availability',
    'table.view', 'table.manage', 'table.merge', 'table.transfer',
    'inventory.view', 'inventory.adjust',
    'reports.sales', 'reports.inventory', 'reports.staff', 'reports.export',
    'staff.view', 'staff.create', 'staff.edit',
  ],
  cashier: [
    'pos.access', 'pos.create_order', 'pos.modify_order', 'pos.hold_order',
    'payment.collect', 'menu.view', 'table.view',
  ],
  waiter: [
    'pos.access', 'pos.create_order', 'table.view', 'table.transfer', 'menu.view',
  ],
  kitchen: ['menu.view'],
  accountant: [
    'reports.sales', 'reports.inventory', 'reports.staff', 'reports.export',
    'payment.view_reports', 'inventory.view',
  ],
};

const DEMO_STAFF = [
  { id: 'u1', name: 'Anubhav', email: 'anubhav@restaurant.com', phone: '9876543210', role: 'owner', pin: '2716', is_active: true, last_login: '2025-01-15T10:30:00Z', branches: ['Main Branch'] },
  { id: 'u2', name: 'Rahul Kumar', email: 'rahul@restaurant.com', phone: '9876543211', role: 'manager', pin: '1234', is_active: true, last_login: '2025-01-15T09:15:00Z', branches: ['Main Branch'] },
  { id: 'u3', name: 'Priya Singh', email: 'priya@restaurant.com', phone: '9876543212', role: 'cashier', pin: '5678', is_active: true, last_login: '2025-01-15T11:00:00Z', branches: ['Main Branch'] },
  { id: 'u4', name: 'Amit Sharma', email: 'amit@restaurant.com', phone: '9876543213', role: 'waiter', pin: '4321', is_active: true, last_login: '2025-01-14T18:45:00Z', branches: ['Main Branch'] },
  { id: 'u5', name: 'Deepak Chef', email: 'deepak@restaurant.com', phone: '9876543214', role: 'kitchen', pin: '8765', is_active: true, last_login: '2025-01-15T06:00:00Z', branches: ['Main Branch'] },
  { id: 'u6', name: 'Suman Verma', email: 'suman@restaurant.com', phone: '9876543215', role: 'accountant', pin: '9999', is_active: false, last_login: '2025-01-10T14:20:00Z', branches: ['Main Branch'] },
];

const DEMO_ACTIVITY = [
  { id: 'a1', user: 'Anubhav', action: 'Updated payment settings', time: '2 min ago', type: 'settings' },
  { id: 'a2', user: 'Priya Singh', action: 'Processed refund #ORD-1045', time: '15 min ago', type: 'payment' },
  { id: 'a3', user: 'Rahul Kumar', action: 'Added new menu item: Tandoori Platter', time: '1 hour ago', type: 'menu' },
  { id: 'a4', user: 'Amit Sharma', action: 'Transferred Table 5 → Table 8', time: '2 hours ago', type: 'table' },
  { id: 'a5', user: 'Anubhav', action: 'Created staff account: Suman Verma', time: '1 day ago', type: 'staff' },
];

interface StaffForm {
  name: string;
  email: string;
  phone: string;
  role: string;
  pin: string;
  is_active: boolean;
  branches: string[];
  custom_permissions: string[];
}

const emptyStaffForm: StaffForm = {
  name: '', email: '', phone: '', role: 'waiter',
  pin: '', is_active: true, branches: ['Main Branch'],
  custom_permissions: [],
};

export default function StaffPage() {
  const [activeTab, setActiveTab] = useState<'staff' | 'roles' | 'activity'>('staff');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [staff, setStaff] = useState(DEMO_STAFF);
  const [showModal, setShowModal] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);
  const [editingStaff, setEditingStaff] = useState<string | null>(null);
  const [staffForm, setStaffForm] = useState<StaffForm>(emptyStaffForm);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [showPin, setShowPin] = useState<string | null>(null);

  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const matchesSearch = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = filterRole === 'all' || s.role === filterRole;
      return matchesSearch && matchesRole;
    });
  }, [staff, searchQuery, filterRole]);

  const openModal = (staffId?: string) => {
    if (staffId) {
      const s = staff.find((x) => x.id === staffId);
      if (s) {
        setStaffForm({
          name: s.name, email: s.email, phone: s.phone,
          role: s.role, pin: s.pin, is_active: s.is_active,
          branches: s.branches, custom_permissions: [],
        });
        setEditingStaff(staffId);
      }
    } else {
      setStaffForm(emptyStaffForm);
      setEditingStaff(null);
    }
    setShowModal(true);
  };

  const saveStaff = () => {
    if (!staffForm.name || !staffForm.email || !staffForm.pin) {
      toast.error('Name, email and PIN are required');
      return;
    }
    if (staffForm.pin.length < 4) {
      toast.error('PIN must be at least 4 digits');
      return;
    }
    if (editingStaff) {
      setStaff((prev) => prev.map((s) =>
        s.id === editingStaff
          ? { ...s, name: staffForm.name, email: staffForm.email, phone: staffForm.phone, role: staffForm.role, pin: staffForm.pin, is_active: staffForm.is_active, branches: staffForm.branches }
          : s
      ));
      toast.success('Staff updated!');
    } else {
      setStaff((prev) => [...prev, {
        id: `u-${Date.now()}`,
        name: staffForm.name,
        email: staffForm.email,
        phone: staffForm.phone,
        role: staffForm.role,
        pin: staffForm.pin,
        is_active: staffForm.is_active,
        last_login: '',
        branches: staffForm.branches,
      }]);
      toast.success('Staff added!');
    }
    setShowModal(false);
  };

  const deleteStaff = (id: string) => {
    if (staff.find((s) => s.id === id)?.role === 'owner') {
      toast.error('Cannot delete owner account');
      return;
    }
    setStaff((prev) => prev.filter((s) => s.id !== id));
    toast.success('Staff removed');
  };

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-lg flex items-center gap-2">
            <Users size={20} className="text-primary-600" />
            Staff Management
          </h1>
          <button onClick={() => openModal()} className="btn-primary text-sm gap-1.5 py-2">
            <UserPlus size={16} />
            Add Staff
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto p-4 space-y-4">
        {/* Tabs */}
        <div className="flex gap-2">
          {[
            { key: 'staff' as const, label: `Staff (${staff.length})`, icon: Users },
            { key: 'roles' as const, label: 'Roles & Permissions', icon: Shield },
            { key: 'activity' as const, label: 'Activity Log', icon: Activity },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={cn(
                'px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5',
                activeTab === key ? 'bg-primary-600 text-white' : 'bg-white text-surface-600 border border-surface-200'
              )}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* ── Staff Tab ── */}
        {activeTab === 'staff' && (
          <>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search staff..."
                  className="input pl-9 py-2 text-sm"
                />
              </div>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="input w-auto py-2 text-sm"
              >
                <option value="all">All Roles</option>
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              {filteredStaff.map((s) => {
                const role = ROLES.find((r) => r.id === s.role);
                return (
                  <div
                    key={s.id}
                    className={cn(
                      'bg-white rounded-xl border border-surface-100 p-4 flex items-center gap-4',
                      !s.is_active && 'opacity-60'
                    )}
                  >
                    <div className="w-11 h-11 bg-primary-100 rounded-full flex items-center justify-center shrink-0">
                      <span className="font-bold text-primary-700">{s.name.charAt(0)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm truncate">{s.name}</p>
                        <span className={cn('badge text-[10px] py-0.5', role?.color)}>
                          {role?.name}
                        </span>
                        {!s.is_active && <span className="badge-danger text-[10px] py-0.5">Inactive</span>}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-surface-500">
                        <span className="flex items-center gap-1"><Mail size={10} />{s.email}</span>
                        <span className="flex items-center gap-1"><Phone size={10} />{s.phone}</span>
                      </div>
                      {s.last_login && (
                        <p className="text-[10px] text-surface-400 mt-0.5 flex items-center gap-1">
                          <Clock size={10} /> Last login: {new Date(s.last_login).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => setShowPin(showPin === s.id ? null : s.id)}
                        className="btn-ghost p-2"
                        title="Show PIN"
                      >
                        {showPin === s.id ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                      {showPin === s.id && (
                        <span className="text-xs font-mono bg-surface-100 px-2 py-1 rounded">{s.pin}</span>
                      )}
                      <button
                        onClick={() => {
                          setStaff((prev) => prev.map((x) => x.id === s.id ? { ...x, is_active: !x.is_active } : x));
                        }}
                      >
                        {s.is_active ? (
                          <ToggleRight size={28} className="text-primary-600" />
                        ) : (
                          <ToggleLeft size={28} className="text-surface-300" />
                        )}
                      </button>
                      <button onClick={() => openModal(s.id)} className="btn-ghost p-2">
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => deleteStaff(s.id)} className="btn-ghost p-2 text-red-500">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── Roles Tab ── */}
        {activeTab === 'roles' && (
          <div className="space-y-3">
            {ROLES.map((role) => {
              const perms = ROLE_PERMISSIONS[role.id] || [];
              const isExpanded = selectedRole === role.id;
              return (
                <div key={role.id} className="bg-white rounded-xl border border-surface-100 overflow-hidden">
                  <button
                    onClick={() => setSelectedRole(isExpanded ? null : role.id)}
                    className="w-full flex items-center gap-3 p-4 text-left"
                  >
                    <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', role.color)}>
                      <Shield size={18} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{role.name}</p>
                      <p className="text-xs text-surface-500">{role.description}</p>
                    </div>
                    <span className="text-xs text-surface-400">{perms.length} permissions</span>
                    <ChevronDown size={16} className={cn('transition-transform', isExpanded && 'rotate-180')} />
                  </button>
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-0 border-t border-surface-50">
                      {Object.entries(ALL_PERMISSIONS).map(([group, groupPerms]) => {
                        const groupActive = groupPerms.filter((p) => perms.includes(p));
                        if (groupActive.length === 0) return null;
                        return (
                          <div key={group} className="mt-3">
                            <p className="text-xs font-semibold text-surface-500 uppercase mb-1">{group}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {groupPerms.map((perm) => (
                                <span
                                  key={perm}
                                  className={cn(
                                    'text-[10px] px-2 py-1 rounded-full font-medium',
                                    perms.includes(perm) ? 'bg-green-100 text-green-700' : 'bg-surface-100 text-surface-400'
                                  )}
                                >
                                  {perm.split('.')[1]?.replace(/_/g, ' ')}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Activity Log Tab ── */}
        {activeTab === 'activity' && (
          <div className="bg-white rounded-xl border border-surface-100 divide-y divide-surface-50">
            {DEMO_ACTIVITY.map((act) => (
              <div key={act.id} className="px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 bg-surface-100 rounded-full flex items-center justify-center shrink-0">
                  <Activity size={14} className="text-surface-500" />
                </div>
                <div className="flex-1">
                  <p className="text-sm">
                    <span className="font-medium">{act.user}</span>{' '}
                    <span className="text-surface-600">{act.action}</span>
                  </p>
                </div>
                <span className="text-xs text-surface-400 shrink-0">{act.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Staff Modal ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100 shrink-0">
              <h2 className="font-bold text-lg">{editingStaff ? 'Edit Staff' : 'Add Staff'}</h2>
              <button onClick={() => setShowModal(false)} className="btn-ghost p-2"><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Full Name <span className="text-danger">*</span></label>
                <input
                  type="text" value={staffForm.name}
                  onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
                  className="input" placeholder="Enter full name" autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Email <span className="text-danger">*</span></label>
                  <input
                    type="email" value={staffForm.email}
                    onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                    className="input" placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Phone</label>
                  <input
                    type="tel" value={staffForm.phone}
                    onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
                    className="input" placeholder="9876543210"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Role <span className="text-danger">*</span></label>
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((role) => (
                    <button
                      key={role.id}
                      onClick={() => setStaffForm((p) => ({ ...p, role: role.id }))}
                      className={cn(
                        'px-3 py-2.5 rounded-xl text-xs font-medium border-2 text-center transition-all',
                        staffForm.role === role.id
                          ? 'border-primary-500 bg-primary-50 text-primary-700'
                          : 'border-surface-200 text-surface-600'
                      )}
                    >
                      {role.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Login PIN <span className="text-danger">*</span></label>
                <input
                  type="text" value={staffForm.pin}
                  onChange={(e) => setStaffForm((p) => ({ ...p, pin: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                  className="input font-mono text-center text-lg tracking-[0.5em]"
                  placeholder="● ● ● ●" maxLength={6}
                />
                <p className="text-[10px] text-surface-400 mt-1">4-6 digit PIN for quick login</p>
              </div>

              <div className="flex items-center justify-between bg-surface-50 rounded-xl p-3">
                <span className="text-sm font-medium">Account Active</span>
                <button onClick={() => setStaffForm((p) => ({ ...p, is_active: !p.is_active }))}>
                  {staffForm.is_active ? (
                    <ToggleRight size={32} className="text-primary-600" />
                  ) : (
                    <ToggleLeft size={32} className="text-surface-300" />
                  )}
                </button>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-surface-100 shrink-0">
              <button onClick={saveStaff} className="btn-primary w-full py-3 text-sm font-semibold gap-2">
                <Save size={16} />
                {editingStaff ? 'Update Staff' : 'Add Staff'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
