import { useEffect, useMemo, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import type { AppData } from './types/supplement';
import { LocalStorageAdapter, SupabaseAdapter, withFreshIds, type StorageAdapter } from './services/storage';
import { supabase } from './lib/supabase';
import { AuthProvider } from './state/AuthProvider';
import { useAuth } from './state/useAuth';
import { AppDataProvider } from './state/AppDataProvider';
import { Layout } from './components/Layout';
import { TodayPage } from './pages/TodayPage';
import { CabinetPage } from './pages/CabinetPage';
import { HistoryPage } from './pages/HistoryPage';
import { AuthScreen } from './pages/AuthScreen';
import { MigrationScreen } from './pages/MigrationScreen';

const MIGRATION_KEY_PREFIX = 'zerofitness:migration:';

type MigrationState = { status: 'checking' } | { status: 'pending'; local: AppData } | { status: 'done' };

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Wird geladen">
      <LoaderCircle className="size-8 animate-spin text-primary" aria-hidden />
    </div>
  );
}

function AppRoutes({ adapter, storageKey }: { adapter: StorageAdapter; storageKey: string }) {
  return (
    <AppDataProvider key={storageKey} adapter={adapter}>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<TodayPage />} />
            <Route path="schrank" element={<CabinetPage />} />
            <Route path="verlauf" element={<HistoryPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppDataProvider>
  );
}

function CloudApp({ userId }: { userId: string }) {
  const local = useMemo(() => new LocalStorageAdapter(), []);
  const cloud = useMemo(() => (supabase ? new SupabaseAdapter(supabase, userId) : null), [userId]);
  const migrationKey = `${MIGRATION_KEY_PREFIX}${userId}`;
  const [migration, setMigration] = useState<MigrationState>({ status: 'checking' });

  useEffect(() => {
    let active = true;
    if (window.localStorage.getItem(migrationKey)) {
      setMigration({ status: 'done' });
      return;
    }
    local.loadAll().then((data) => {
      if (!active) return;
      if (data.supplements.length === 0) {
        window.localStorage.setItem(migrationKey, 'empty');
        setMigration({ status: 'done' });
      } else {
        setMigration({ status: 'pending', local: data });
      }
    });
    return () => {
      active = false;
    };
  }, [local, migrationKey]);

  if (!cloud || migration.status === 'checking') return <Splash />;

  if (migration.status === 'pending') {
    return (
      <MigrationScreen
        local={migration.local}
        onMigrate={async () => {
          await cloud.mergeAll(withFreshIds(migration.local));
          window.localStorage.setItem(migrationKey, 'migrated');
          setMigration({ status: 'done' });
        }}
        onSkip={() => {
          window.localStorage.setItem(migrationKey, 'declined');
          setMigration({ status: 'done' });
        }}
      />
    );
  }

  return <AppRoutes adapter={cloud} storageKey={`cloud:${userId}`} />;
}

function AppShell() {
  const { configured, loading, user, localMode } = useAuth();
  const localAdapter = useMemo(() => new LocalStorageAdapter(), []);

  if (loading) return <Splash />;
  if (user) return <CloudApp key={user.id} userId={user.id} />;
  if (configured && !localMode) return <AuthScreen />;
  return <AppRoutes adapter={localAdapter} storageKey="local" />;
}

export function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
