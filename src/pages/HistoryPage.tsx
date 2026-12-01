import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { CircleCheck, Cloud, Database, Download, HardDrive, Lock, LogIn, LogOut, Mail, Sparkles, Trash, TriangleExclamationPoint, Upload } from 'lucide-react';
import { useAppData } from '../state/useAppData';
import { useAuth } from '../state/useAuth';
import { formatDayMonth, formatWeekdayShort, parseDateKey, todayKey } from '../lib/dates';
import { STREAK_THRESHOLD, adherenceSeries, averageRatio, buildIndex, currentStreak, type DaySeriesEntry } from '../lib/intake';
import { formatPercent } from '../lib/labels';
import { backupFileName, parseBackup, serializeBackup } from '../services/storage';
import { createDemoData } from '../data/demo';
import type { AppData } from '../types/supplement';
import { ConfirmSheet } from '../components/Sheet';
import { Button, Card, PageHeader } from '../components/ui';

type Notice = { tone: 'success' | 'error'; text: string } | null;

type PendingAction = { kind: 'import'; data: AppData } | { kind: 'demo' } | { kind: 'reset' } | null;

const SUPPORT_MAIL = 'teamzeroapps@gmail.com';

function ratioClass(ratio: number | null): string {
  if (ratio === null) return 'bg-surface-2';
  if (ratio >= 1) return 'bg-emerald-400';
  if (ratio >= STREAK_THRESHOLD) return 'bg-emerald-500/60';
  if (ratio >= 0.5) return 'bg-amber-400/70';
  return 'bg-rose-400/60';
}

function describe(entry: DaySeriesEntry): string {
  const { ratio, taken, due, skipped } = entry.stats;
  const day = `${formatWeekdayShort(entry.date)} ${formatDayMonth(entry.date)}`;
  if (ratio === null) return `${day}: keine Einnahmen fällig`;
  return `${day}: ${formatPercent(ratio)} (${taken} von ${due - skipped})`;
}

function SummaryValue({ label, ratio }: { label: string; ratio: number | null }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-2xl font-semibold tabular-nums">{ratio === null ? '–' : formatPercent(ratio)}</p>
    </div>
  );
}

export function HistoryPage() {
  const { data, exportBackup, replaceAll, resetAll } = useAppData();
  const { configured, user, signOut, requestLogin } = useAuth();
  const cloud = user !== null;
  const scope = cloud ? 'in deinem Konto' : 'auf diesem Gerät';
  const [notice, setNotice] = useState<Notice>(null);
  const [pending, setPending] = useState<PendingAction>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const today = todayKey();

  const index = useMemo(() => buildIndex(data), [data]);
  const week = useMemo(() => adherenceSeries(data, index, today, 7), [data, index, today]);
  const month = useMemo(() => adherenceSeries(data, index, today, 30), [data, index, today]);
  const streak = useMemo(() => currentStreak(data, index, today), [data, index, today]);
  const monthOffset = (parseDateKey(month[0].date).getDay() + 6) % 7;

  const handleExport = async () => {
    const backup = await exportBackup();
    const blob = new Blob([serializeBackup(backup)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName(today);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNotice({ tone: 'success', text: 'Backup wurde heruntergeladen.' });
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const parsed = parseBackup(await file.text());
      setPending({ kind: 'import', data: parsed });
    } catch (error) {
      setNotice({ tone: 'error', text: error instanceof Error ? error.message : 'Die Datei konnte nicht gelesen werden.' });
    }
  };

  const confirmPending = async () => {
    if (!pending) return;
    const action = pending;
    setPending(null);
    if (action.kind === 'import') {
      await replaceAll(action.data);
      setNotice({ tone: 'success', text: `Backup importiert: ${action.data.supplements.length} Supplements.` });
    } else if (action.kind === 'demo') {
      await replaceAll(createDemoData(today));
      setNotice({ tone: 'success', text: 'Demo-Daten wurden geladen.' });
    } else {
      await resetAll();
      setNotice({ tone: 'success', text: 'Alle Daten wurden gelöscht.' });
    }
  };

  const confirmTexts = {
    import: {
      title: 'Backup importieren?',
      message: `Alle aktuellen Daten ${scope} werden durch das Backup ersetzt.`,
      label: 'Importieren',
    },
    demo: {
      title: 'Demo-Daten laden?',
      message: 'Alle aktuellen Daten werden durch Beispieldaten mit Verlauf der letzten Wochen ersetzt. Exportiere vorher ein Backup, falls du sie behalten willst.',
      label: 'Demo laden',
    },
    reset: {
      title: 'Alle Daten löschen?',
      message: `Supplements, Einnahmezeiten, Verlauf und Trainingstage werden ${scope} dauerhaft gelöscht.`,
      label: 'Alles löschen',
    },
  } as const;

  const confirmText = pending ? confirmTexts[pending.kind] : null;

  return (
    <div>
      <PageHeader title="Verlauf" subtitle="Adhärenz und Datenverwaltung" />

      <div className="space-y-4">
        <Card className="p-4">
          <div className="grid grid-cols-3 gap-3">
            <SummaryValue label="7 Tage" ratio={averageRatio(week)} />
            <SummaryValue label="30 Tage" ratio={averageRatio(month)} />
            <div>
              <p className="text-xs text-muted">Streak</p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums">
                {streak} <span className="text-sm font-medium text-muted">{streak === 1 ? 'Tag' : 'Tage'}</span>
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-faint">
            Anteil eingenommener an fälligen Einnahmen pro Tag, übersprungene zählen nicht mit. Ein Tag zählt für den Streak ab{' '}
            {formatPercent(STREAK_THRESHOLD)}.
          </p>
        </Card>

        <Card className="p-4">
          <h2 className="mb-4 text-sm font-semibold">Letzte 7 Tage</h2>
          <ol className="grid grid-cols-7 gap-2">
            {week.map((entry) => {
              const { ratio } = entry.stats;
              const height = ratio === null ? 0 : Math.max(4, Math.round(ratio * 100));
              return (
                <li key={entry.date} className="flex flex-col items-center gap-1.5" title={describe(entry)}>
                  <span className="text-[11px] font-medium tabular-nums text-muted">{ratio === null ? '–' : Math.round(ratio * 100)}</span>
                  <div className="flex h-28 w-full max-w-10 items-end overflow-hidden rounded-lg bg-surface-2">
                    <div className={`w-full rounded-lg ${ratioClass(ratio)}`} style={{ height: `${height}%` }} />
                  </div>
                  <span className={`text-xs ${entry.date === today ? 'font-semibold text-primary-hover' : 'text-muted'}`}>
                    {formatWeekdayShort(entry.date)}
                  </span>
                  <span className="sr-only">{describe(entry)}</span>
                </li>
              );
            })}
          </ol>
        </Card>

        <Card className="p-4">
          <h2 className="mb-4 text-sm font-semibold">Letzte 30 Tage</h2>
          <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[11px] text-faint" aria-hidden>
            {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <ol className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: monthOffset }, (_, i) => (
              <li key={`pad-${i}`} aria-hidden />
            ))}
            {month.map((entry) => (
              <li
                key={entry.date}
                title={describe(entry)}
                className={`flex aspect-square items-center justify-center rounded-lg text-[11px] font-medium tabular-nums ${ratioClass(
                  entry.stats.ratio,
                )} ${entry.stats.ratio !== null && entry.stats.ratio >= STREAK_THRESHOLD ? 'text-emerald-950' : 'text-ink/80'} ${
                  entry.date === today ? 'ring-2 ring-primary-hover ring-offset-2 ring-offset-surface' : ''
                }`}
              >
                {parseDateKey(entry.date).getDate()}
                <span className="sr-only">{describe(entry)}</span>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
            {[
              { label: '100 %', cls: 'bg-emerald-400' },
              { label: `ab ${formatPercent(STREAK_THRESHOLD)}`, cls: 'bg-emerald-500/60' },
              { label: 'ab 50 %', cls: 'bg-amber-400/70' },
              { label: 'unter 50 %', cls: 'bg-rose-400/60' },
              { label: 'nichts fällig', cls: 'bg-surface-2' },
            ].map((item) => (
              <span key={item.label} className="flex items-center gap-1.5">
                <span className={`size-3 rounded ${item.cls}`} aria-hidden />
                {item.label}
              </span>
            ))}
          </div>
        </Card>

        <h2 className="pt-4 text-lg font-semibold tracking-tight">Daten & Einstellungen</h2>

        <Card className="flex flex-wrap items-center gap-3 p-4">
          <span
            className={`flex size-10 items-center justify-center rounded-xl ${
              cloud ? 'bg-emerald-500/15 text-emerald-300' : 'bg-surface-2 text-muted'
            }`}
          >
            {cloud ? <Cloud className="size-5" aria-hidden /> : <HardDrive className="size-5" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{cloud ? 'Cloud verbunden' : 'Lokal gespeichert'}</p>
            <p className="truncate text-xs text-muted">
              {cloud
                ? `Angemeldet als ${user.email ?? 'unbekannt'} · Synchronisiert auf allen Geräten`
                : configured
                  ? 'Ohne Konto. Melde dich an, um geräteübergreifend zu synchronisieren.'
                  : 'Ohne Konto. Cloud-Sync ist in dieser Version nicht eingerichtet.'}
            </p>
          </div>
          {cloud ? (
            <Button onClick={() => signOut()} className="w-full sm:w-auto">
              <LogOut className="size-4" aria-hidden />
              Abmelden
            </Button>
          ) : (
            configured && (
              <Button variant="primary" onClick={requestLogin} className="w-full sm:w-auto">
                <LogIn className="size-4" aria-hidden />
                Anmelden
              </Button>
            )
          )}
        </Card>

        {notice && (
          <div
            role="status"
            className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${
              notice.tone === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {notice.tone === 'success' ? (
              <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            ) : (
              <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
            {notice.text}
          </div>
        )}

        <Card className="divide-y divide-line">
          <div className="flex flex-wrap items-center gap-3 p-4">
            <Database className="size-5 text-primary-hover" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Backup</p>
              <p className="text-xs text-muted">Alle Daten als JSON-Datei sichern oder wiederherstellen.</p>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <Button onClick={handleExport} className="flex-1">
                <Download className="size-4" aria-hidden />
                Export
              </Button>
              <Button onClick={() => fileInput.current?.click()} className="flex-1">
                <Upload className="size-4" aria-hidden />
                Import
              </Button>
            </div>
            <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />
          </div>
          <div className="flex flex-wrap items-center gap-3 p-4">
            <Sparkles className="size-5 text-primary-hover" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Demo-Daten</p>
              <p className="text-xs text-muted">Beispiel-Supplements mit fünf Wochen Verlauf zum Ausprobieren.</p>
            </div>
            <Button onClick={() => setPending({ kind: 'demo' })} className="w-full sm:w-auto">
              Demo laden
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 p-4">
            <Trash className="size-5 text-rose-400" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Alle Daten löschen</p>
              <p className="text-xs text-muted">Löscht alle Daten {scope}.</p>
            </div>
            <Button variant="danger" onClick={() => setPending({ kind: 'reset' })} className="w-full sm:w-auto">
              Löschen
            </Button>
          </div>
        </Card>

        <Card className="divide-y divide-line">
          <div className="flex items-start gap-3 p-4">
            <Lock className="mt-0.5 size-5 text-emerald-400" aria-hidden />
            <p className="text-sm text-muted">
              {cloud
                ? 'Deine Daten liegen in deinem Konto und sind per Row Level Security nur für dich zugänglich. Keine Werbung, kein Tracking.'
                : 'Deine Daten werden ausschließlich lokal in diesem Browser gespeichert. Kein Konto, keine Werbung, kein Tracking.'}
            </p>
          </div>
          <a
            href={`mailto:${SUPPORT_MAIL}?subject=${encodeURIComponent('Feedback ZeroFitness')}`}
            className="flex items-center gap-3 p-4 text-sm font-medium transition-colors hover:bg-surface-2"
          >
            <Mail className="size-5 text-primary-hover" aria-hidden />
            Feedback senden
          </a>
        </Card>
      </div>

      <ConfirmSheet
        open={pending !== null}
        title={confirmText?.title ?? ''}
        message={confirmText?.message ?? ''}
        confirmLabel={confirmText?.label ?? ''}
        danger={pending?.kind !== 'import'}
        onCancel={() => setPending(null)}
        onConfirm={confirmPending}
      />
    </div>
  );
}
