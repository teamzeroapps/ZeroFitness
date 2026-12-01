import { Cloud, HardDrive } from 'lucide-react';
import { useAuth } from '../state/useAuth';

export function SyncStatus({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  const cloud = user !== null;
  const Icon = cloud ? Cloud : HardDrive;
  const fullLabel = cloud ? 'Cloud verbunden' : 'Lokal gespeichert';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
        cloud ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-line bg-surface text-muted'
      }`}
      title={cloud && user.email ? `Angemeldet als ${user.email}` : 'Daten liegen nur auf diesem Gerät'}
      aria-label={fullLabel}
    >
      <Icon className="size-3.5" aria-hidden />
      <span aria-hidden>{compact ? (cloud ? 'Cloud' : 'Lokal') : fullLabel}</span>
    </span>
  );
}
