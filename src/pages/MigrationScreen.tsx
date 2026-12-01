import { useState } from 'react';
import { CloudUpload, LoaderCircle } from 'lucide-react';
import type { AppData } from '../types/supplement';
import { Button } from '../components/ui';

interface MigrationScreenProps {
  local: AppData;
  onMigrate(): Promise<void>;
  onSkip(): void;
}

export function MigrationScreen({ local, onMigrate, onSkip }: MigrationScreenProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const migrate = async () => {
    setBusy(true);
    setError(null);
    try {
      await onMigrate();
    } catch {
      setError('Die Übertragung ist fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.');
      setBusy(false);
    }
  };

  const supplementCount = local.supplements.length;
  const logCount = local.logs.filter((l) => l.taken_at !== null || l.skipped).length;

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-6">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary-hover">
          <CloudUpload className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Lokale Daten übernehmen?</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Auf diesem Gerät sind {supplementCount} {supplementCount === 1 ? 'Supplement' : 'Supplements'} und {logCount}{' '}
          {logCount === 1 ? 'Einnahme-Eintrag' : 'Einnahme-Einträge'} ohne Konto gespeichert. Sollen sie in dein Konto übertragen werden?
          Vorhandene Cloud-Daten bleiben erhalten.
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2">
          <Button variant="primary" onClick={migrate} disabled={busy}>
            {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <CloudUpload className="size-4" aria-hidden />}
            {busy ? 'Wird übertragen' : 'Daten übernehmen'}
          </Button>
          <Button variant="ghost" onClick={onSkip} disabled={busy}>
            Nicht übernehmen
          </Button>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-faint">Diese Frage erscheint pro Konto nur einmal. Die lokale Kopie bleibt auf dem Gerät.</p>
      </div>
    </div>
  );
}
