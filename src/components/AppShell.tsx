import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

import { useAuth } from '@/hooks/AuthContext';

function ZavaMark() {
  return (
    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-base font-black text-white shadow-sm">
      Z
    </span>
  );
}

const tabClass = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
    isActive
      ? 'bg-gray-900 text-white shadow-sm'
      : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800',
  ].join(' ');

/**
 * App chrome shared across all authenticated pages: Zava branding, the
 * Driver/Customer mode switch, and the signed-in user with a sign-out action.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <NavLink to="/driver" className="flex items-center gap-2">
            <ZavaMark />
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight">
                Zava Deliveries
              </div>
              <div className="text-[11px] text-gray-400">
                Proof of delivery
              </div>
            </div>
          </NavLink>

          <nav className="ml-2 flex items-center gap-1 rounded-full bg-gray-100 p-1">
            <NavLink to="/driver" className={tabClass}>
              Driver
            </NavLink>
            <NavLink to="/customer" className={tabClass}>
              Customer
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span
              className="hidden max-w-[12rem] truncate text-xs text-gray-500 sm:block"
              title={user?.email}
            >
              {user?.name ?? user?.email}
            </span>
            <button
              onClick={() => void signOut()}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
    </div>
  );
}
