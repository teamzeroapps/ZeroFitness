import { ChevronRight, Package } from 'lucide-react';
import type { IntakeSchedule, Supplement } from '../types/supplement';
import { CATEGORY_META, TIME_SLOTS, TIME_SLOT_META, formatAmount, formatDays } from '../lib/labels';
import { isLowStock, rangeInDays } from '../lib/intake';
import { Badge } from './ui';

interface SupplementCardProps {
  supplement: Supplement;
  schedules: IntakeSchedule[];
  trainingFrequency: number;
  onOpen(): void;
}

export function SupplementCard({ supplement, schedules, trainingFrequency, onOpen }: SupplementCardProps) {
  const category = CATEGORY_META[supplement.category];
  const range = rangeInDays(supplement, schedules, trainingFrequency);
  const low = isLowStock(supplement, schedules, trainingFrequency);
  const sorted = [...schedules].sort((a, b) => TIME_SLOTS.indexOf(a.time_slot) - TIME_SLOTS.indexOf(b.time_slot));

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group flex w-full flex-col gap-3 rounded-2xl border bg-surface p-4 text-left transition-colors hover:border-primary/50 ${
        supplement.is_active ? 'border-line' : 'border-line/60 opacity-75'
      }`}
    >
      <div className="flex w-full items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-primary-hover">
          <category.icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{supplement.name}</span>
          <span className="block truncate text-xs text-muted">
            {[supplement.brand, category.label].filter(Boolean).join(' · ')}
          </span>
        </span>
        <Badge tone={supplement.is_active ? 'success' : 'neutral'}>{supplement.is_active ? 'Aktiv' : 'Pausiert'}</Badge>
        <ChevronRight className="mt-0.5 size-5 shrink-0 text-faint transition-colors group-hover:text-muted" aria-hidden />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-sm font-medium">{formatAmount(supplement.dosage_amount, supplement.dosage_unit)}</span>
        {sorted.map((schedule) => {
          const slot = TIME_SLOT_META[schedule.time_slot];
          return (
            <Badge key={schedule.id} tone={schedule.training_day_only ? 'primary' : 'neutral'}>
              <slot.icon className="size-3.5" aria-hidden />
              {slot.label}
            </Badge>
          );
        })}
      </div>

      {supplement.stock_remaining !== null && (
        <div className={`flex items-center gap-2 text-xs ${low ? 'text-amber-300' : 'text-muted'}`}>
          <Package className="size-3.5" aria-hidden />
          <span>
            {formatAmount(supplement.stock_remaining, supplement.dosage_unit)} übrig
            {range !== null && ` · reicht ca. ${formatDays(range)}`}
          </span>
          {low && <Badge tone="warning">Nachkaufen</Badge>}
        </div>
      )}
    </button>
  );
}
