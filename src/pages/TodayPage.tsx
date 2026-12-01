import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, Eye, Flame, PackageOpen, Plus } from 'lucide-react';
import { useAppData } from '../state/useAppData';
import { addDays, formatLongDate, todayKey } from '../lib/dates';
import { STREAK_THRESHOLD, buildIndex, currentStreak, dueItems, isLowStock, trainingFrequency } from '../lib/intake';
import { TIME_SLOTS, TIME_SLOT_META, formatPercent } from '../lib/labels';
import { IntakeRow } from '../components/IntakeRow';
import { Card, PageHeader, SegmentedControl, Switch } from '../components/ui';

type DayOffset = '-1' | '0' | '1';

const DAY_OPTIONS = [
  { value: '-1', label: 'Gestern' },
  { value: '0', label: 'Heute' },
  { value: '1', label: 'Morgen' },
] as const satisfies readonly { value: DayOffset; label: string }[];

export function TodayPage() {
  const { data, ready, setIntakeStatus, setTrainingDay } = useAppData();
  const [offset, setOffset] = useState<DayOffset>('0');
  const today = todayKey();
  const date = addDays(today, Number(offset));
  const isFuture = date > today;

  const index = useMemo(() => buildIndex(data), [data]);
  const isTrainingDay = index.trainingDays.has(date);
  const frequency = useMemo(() => trainingFrequency(index, today), [index, today]);
  const streak = useMemo(() => currentStreak(data, index, today), [data, index, today]);

  const allItems = useMemo(() => dueItems(data, index, date, true), [data, index, date]);
  const items = allItems.filter((item) => isTrainingDay || !item.schedule.training_day_only);
  const hiddenCount = allItems.length - items.length;
  const takenCount = items.filter((item) => item.status === 'taken').length;
  const skippedCount = items.filter((item) => item.status === 'skipped').length;
  const relevant = items.length - skippedCount;
  const ratio = relevant > 0 ? takenCount / relevant : 0;

  const groups = TIME_SLOTS.map((slot) => ({
    slot,
    items: items
      .filter((item) => item.schedule.time_slot === slot)
      .sort((a, b) => a.supplement.name.localeCompare(b.supplement.name, 'de')),
  })).filter((group) => group.items.length > 0);

  const hasSupplements = data.supplements.length > 0;

  return (
    <div>
      <PageHeader title="Heute" subtitle={formatLongDate(date)} />

      <div className="space-y-3">
        <SegmentedControl<DayOffset> label="Tag auswählen" options={DAY_OPTIONS} value={offset} onChange={setOffset} />

        <Card className="flex items-center gap-3 px-4 py-3">
          <span
            className={`flex size-10 items-center justify-center rounded-xl ${
              isTrainingDay ? 'bg-primary/15 text-primary-hover' : 'bg-surface-2 text-muted'
            }`}
          >
            <Dumbbell className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Trainingstag aktiv</p>
            <p className="text-xs text-muted">
              {hiddenCount > 0
                ? `${hiddenCount} ${hiddenCount === 1 ? 'Einnahme' : 'Einnahmen'} nur für Trainingstage ausgeblendet`
                : 'Zeigt Einnahmen, die nur an Trainingstagen fällig sind'}
            </p>
          </div>
          <Switch checked={isTrainingDay} onChange={(checked) => setTrainingDay(date, checked)} label="Trainingstag aktiv" />
        </Card>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Card className="p-4">
            <p className="text-xs font-medium text-muted">Fortschritt</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {takenCount} <span className="text-faint">/ {relevant}</span>
              <span className="ml-2 text-sm font-medium text-muted">eingenommen</span>
            </p>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(ratio * 100)}
              aria-label="Tagesfortschritt"
            >
              <div
                className={`h-full rounded-full transition-all ${ratio >= 1 ? 'bg-emerald-400' : 'bg-primary'}`}
                style={{ width: `${Math.round(ratio * 100)}%` }}
              />
            </div>
            {skippedCount > 0 && <p className="mt-2 text-xs text-faint">{skippedCount} übersprungen</p>}
          </Card>
          <Card className="flex min-w-28 flex-col items-center justify-center p-4 text-center">
            <Flame className={`size-6 ${streak > 0 ? 'text-amber-400' : 'text-faint'}`} aria-hidden />
            <p className="mt-1 text-2xl font-semibold tabular-nums">{streak}</p>
            <p className="text-xs text-muted">{streak === 1 ? 'Tag Streak' : 'Tage Streak'}</p>
            <p className="mt-0.5 text-[11px] text-faint">ab {formatPercent(STREAK_THRESHOLD)}</p>
          </Card>
        </div>

        {isFuture && (
          <p className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs text-muted">
            <Eye className="size-4 shrink-0" aria-hidden />
            Vorschau: Einnahmen lassen sich erst am jeweiligen Tag abhaken.
          </p>
        )}
      </div>

      {ready && !hasSupplements && (
        <Card className="mt-6 flex flex-col items-center px-6 py-10 text-center">
          <PackageOpen className="size-10 text-faint" aria-hidden />
          <h2 className="mt-3 font-semibold">Noch keine Supplements</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">
            Lege im Schrank dein erstes Supplement an oder lade unter Verlauf die Demo-Daten zum Ausprobieren.
          </p>
          <Link
            to="/schrank"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            <Plus className="size-4" aria-hidden />
            Zum Schrank
          </Link>
        </Card>
      )}

      {hasSupplements && groups.length === 0 && (
        <p className="mt-6 rounded-2xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
          Für diesen Tag sind keine Einnahmen geplant.
        </p>
      )}

      <div className="mt-6 space-y-6">
        {groups.map(({ slot, items: slotItems }) => {
          const meta = TIME_SLOT_META[slot];
          const done = slotItems.filter((item) => item.status !== 'open').length;
          return (
            <section key={slot} aria-labelledby={`slot-${slot}`}>
              <h2 id={`slot-${slot}`} className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold text-muted">
                <meta.icon className="size-4" aria-hidden />
                {meta.label}
                <span className="ml-auto text-xs font-medium tabular-nums text-faint">
                  {done} / {slotItems.length}
                </span>
              </h2>
              <ul className="space-y-2">
                {slotItems.map((item) => (
                  <IntakeRow
                    key={item.schedule.id}
                    item={item}
                    readOnly={isFuture}
                    lowStock={isLowStock(item.supplement, index.schedulesBySupplement.get(item.supplement.id) ?? [], frequency)}
                    onToggleTaken={() => setIntakeStatus(item.schedule.id, date, item.status === 'taken' ? 'open' : 'taken')}
                    onToggleSkipped={() => setIntakeStatus(item.schedule.id, date, item.status === 'skipped' ? 'open' : 'skipped')}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
