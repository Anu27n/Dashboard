'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Settings as SettingsIcon, LogOut, User, Bell,
  Printer, Globe, Shield, Building, ChevronRight,
} from 'lucide-react';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export default function SettingsPage() {
  const { user, logout } = useAuthStore();
  const [activeSection, setActiveSection] = useState('profile');

  const logoutMutation = useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      logout();
      window.location.href = '/login';
    },
    onError: () => {
      logout();
      window.location.href = '/login';
    },
  });

  const sections = [
    { key: 'profile', label: 'Profile', icon: User },
    { key: 'restaurant', label: 'Restaurant', icon: Building },
    { key: 'notifications', label: 'Notifications', icon: Bell },
    { key: 'printer', label: 'Printer', icon: Printer },
    { key: 'online', label: 'Online Store', icon: Globe },
    { key: 'security', label: 'Security', icon: Shield },
  ];

  const subPages = [
    { href: '/settings/payments', label: 'Payment & Razorpay Settings', desc: 'Configure payment methods, UPI, Razorpay API', icon: '💳' },
    { href: '/settings/tax', label: 'GST & Tax Configuration', desc: 'GSTIN, tax slabs, service charge, e-invoicing', icon: '🧾' },
  ];

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <h1 className="font-bold text-lg flex items-center gap-2">
          <SettingsIcon size={20} className="text-primary-600" />
          Settings
        </h1>
      </header>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        {/* User info card */}
        <div className="bg-white rounded-xl p-4 border border-surface-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
            <span className="text-primary-700 font-bold text-lg">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1">
            <p className="font-semibold">{user?.name || 'User'}</p>
            <p className="text-sm text-surface-500">{user?.email}</p>
            <p className="text-xs text-primary-600 capitalize">{user?.roles?.[0]?.name || 'Staff'}</p>
          </div>
        </div>

        {/* Section buttons */}
        <div className="bg-white rounded-xl border border-surface-100 divide-y divide-surface-50">
          {sections.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveSection(key)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium transition-colors',
                activeSection === key ? 'bg-primary-50 text-primary-700' : 'text-surface-700 hover:bg-surface-50'
              )}
            >
              <Icon size={18} className="shrink-0" />
              {label}
            </button>
          ))}
        </div>

        {/* Sub-page links */}
        <div className="bg-white rounded-xl border border-surface-100 divide-y divide-surface-50">
          {subPages.map(({ href, label, desc, icon }) => (
            <Link
              key={href}
              href={href}
              className="w-full flex items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-surface-700 hover:bg-surface-50 transition-colors"
            >
              <span className="text-lg">{icon}</span>
              <div className="flex-1">
                <p>{label}</p>
                <p className="text-xs text-surface-400 font-normal">{desc}</p>
              </div>
              <ChevronRight size={16} className="text-surface-300" />
            </Link>
          ))}
        </div>

        {/* Settings content based on active section */}
        {activeSection === 'profile' && (
          <div className="bg-white rounded-xl p-4 border border-surface-100 space-y-4">
            <h2 className="font-semibold text-sm">Edit Profile</h2>
            <div>
              <label className="text-sm font-medium mb-1 block">Name</label>
              <input type="text" defaultValue={user?.name} className="input" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Email</label>
              <input type="email" defaultValue={user?.email} className="input" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Phone</label>
              <input type="tel" defaultValue={user?.phone} className="input" />
            </div>
            <button className="btn-primary text-sm py-2.5">Save Changes</button>
          </div>
        )}

        {activeSection === 'printer' && (
          <div className="bg-white rounded-xl p-4 border border-surface-100 space-y-4">
            <h2 className="font-semibold text-sm">Printer Settings</h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Auto-print KOT</p>
                <p className="text-xs text-surface-500">Print KOT automatically after order placement</p>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Auto-print Receipt</p>
                <p className="text-xs text-surface-500">Print receipt after payment</p>
              </div>
              <input type="checkbox" className="w-5 h-5 rounded" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Printer Name</label>
              <input type="text" placeholder="e.g. POS-Printer-1" className="input" />
            </div>
          </div>
        )}

        {activeSection === 'notifications' && (
          <div className="bg-white rounded-xl p-4 border border-surface-100 space-y-4">
            <h2 className="font-semibold text-sm">Notification Preferences</h2>
            {[
              { label: 'New Order Alerts', desc: 'Sound + notification for new orders' },
              { label: 'Low Stock Alerts', desc: 'Alert when inventory is below threshold' },
              { label: 'Daily Summary Email', desc: 'Receive end-of-day report via email' },
            ].map((pref) => (
              <div key={pref.label} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{pref.label}</p>
                  <p className="text-xs text-surface-500">{pref.desc}</p>
                </div>
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Logout */}
        <button
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="w-full bg-white rounded-xl p-4 border border-red-200 flex items-center gap-3 text-left text-danger font-medium hover:bg-red-50 transition-colors"
        >
          <LogOut size={18} />
          {logoutMutation.isPending ? 'Logging out...' : 'Logout'}
        </button>
      </div>
    </div>
  );
}
