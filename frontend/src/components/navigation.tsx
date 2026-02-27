'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShoppingBag, LayoutDashboard, ChefHat, LayoutGrid,
  BarChart3, Package, Users, Settings, UtensilsCrossed,
  UserCog, Tag, Globe, Shield, Map,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/pos', label: 'POS', icon: ShoppingBag },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/kds', label: 'Kitchen', icon: ChefHat },
  { href: '/tables', label: 'Tables', icon: LayoutGrid },
  { href: '/floor-layout', label: 'Floor Plan', icon: Map },
  { href: '/menu', label: 'Menu', icon: UtensilsCrossed },
  { href: '/inventory', label: 'Inventory', icon: Package },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/staff', label: 'Staff', icon: UserCog },
  { href: '/promotions', label: 'Promos', icon: Tag },
  { href: '/online-order', label: 'Online', icon: Globe },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/admin', label: 'Admin', icon: Shield },
];

export function BottomNav() {
  const pathname = usePathname();

  // Only show first 5 on mobile bottom bar
  const mobileItems = navItems.slice(0, 5);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-surface-200 safe-area-bottom z-40 pos:hidden">
      <div className="flex items-stretch">
        {mobileItems.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex-1 flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors',
                active ? 'text-primary-600' : 'text-surface-400'
              )}
            >
              <item.icon size={20} strokeWidth={active ? 2.5 : 1.5} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden pos:flex flex-col w-16 lg:w-56 bg-white border-r border-surface-200 shrink-0 fixed inset-y-0 left-0 z-30">
      {/* Logo */}
      <div className="h-14 flex items-center justify-center lg:justify-start lg:px-4 border-b border-surface-100">
        <span className="text-primary-600 font-bold text-lg hidden lg:block">RestPOS</span>
        <span className="text-primary-600 font-bold text-xl lg:hidden">R</span>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 py-2 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 mx-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                active
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-surface-600 hover:bg-surface-50'
              )}
            >
              <item.icon size={20} strokeWidth={active ? 2 : 1.5} className="shrink-0" />
              <span className="hidden lg:block truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
