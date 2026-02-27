'use client';

import { usePathname } from 'next/navigation';
import { Sidebar, BottomNav } from '@/components/navigation';

const NO_NAV_ROUTES = ['/login', '/register'];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showNav = !NO_NAV_ROUTES.some((r) => pathname?.startsWith(r));

  // KDS has its own full-screen layout
  const isKds = pathname === '/kds';

  if (!showNav || isKds) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 pos:ml-16 lg:ml-56 pb-16 pos:pb-0">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
