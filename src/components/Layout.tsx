import { NavLink, Outlet } from 'react-router-dom';
import { CalendarCheck, ChartColumn, Package, X, type LucideIcon } from 'lucide-react';
import { useAppData } from '../state/useAppData';
import { useAuth } from '../state/useAuth';
import { Logo } from './Logo';
import { SyncStatus } from './SyncStatus';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Heute', icon: CalendarCheck },
  { to: '/schrank', label: 'Schrank', icon: Package },
  { to: '/verlauf', label: 'Verlauf', icon: ChartColumn },
];

export function Layout() {
  const { storageError, dismissStorageError } = useAppData();
  const { user } = useAuth();

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-bg px-4 py-6 md:flex">
        <div className="mb-8 flex items-center gap-2.5 px-2">
          <Logo className="size-8" />
          <span className="text-lg font-semibold tracking-tight">ZeroFitness</span>
        </div>
        <nav className="flex flex-col gap-1" aria-label="Hauptnavigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary/15 text-primary-hover' : 'text-muted hover:bg-surface hover:text-ink'
                }`
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3 px-2">
          <SyncStatus />
          {user?.email && <p className="truncate text-xs text-muted">{user.email}</p>}
          <p className="text-xs leading-relaxed text-faint">Simple. Zero Costs. Yours.</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <Logo className="size-7" />
          <span className="font-semibold tracking-tight">ZeroFitness</span>
          <span className="ml-auto">
            <SyncStatus compact />
          </span>
        </div>
        {storageError && (
          <div className="mx-auto max-w-3xl px-4 pt-4 md:px-8">
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
              <p className="flex-1">{storageError}</p>
              <button type="button" onClick={dismissStorageError} aria-label="Hinweis schließen" className="rounded-lg p-1 hover:bg-rose-500/20">
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        )}
        <main className="mx-auto max-w-3xl px-4 pt-6 pb-28 md:px-8 md:pt-10 md:pb-12">
          <Outlet />
        </main>
      </div>

      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 backdrop-blur md:hidden"
        aria-label="Hauptnavigation"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors ${
                  isActive ? 'text-primary-hover' : 'text-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`rounded-full px-4 py-1 transition-colors ${isActive ? 'bg-primary/15' : ''}`}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
