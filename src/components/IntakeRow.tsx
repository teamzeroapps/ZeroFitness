import { Check, SkipForward, Undo2 } from 'lucide-react';
import type { DueItem } from '../lib/intake';
import { doseFor } from '../lib/intake';
import { formatAmount } from '../lib/labels';
import { Badge } from './ui';

interface IntakeRowProps {
  item: DueItem;
  readOnly: boolean;
  lowStock: boolean;
  onToggleTaken(): void;
  onToggleSkipped(): void;
}

export function IntakeRow({ item, readOnly, lowStock, onToggleTaken, onToggleSkipped }: IntakeRowProps) {
  const { supplement, schedule, status } = item;
  const taken = status === 'taken';
  const skipped = status === 'skipped';
  const dose = formatAmount(doseFor(supplement, schedule), supplement.dosage_unit);

  return (
    <li
      className={`flex items-stretch rounded-2xl border transition-colors ${
        taken ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-line bg-surface'
      }`}
    >
      <button
        type="button"
        onClick={onToggleTaken}
        disabled={readOnly}
        aria-pressed={taken}
        aria-label={taken ? `${supplement.name} als nicht eingenommen markieren` : `${supplement.name} als eingenommen markieren`}
        className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left disabled:cursor-default"
      >
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            taken
              ? 'border-emerald-400 bg-emerald-400 text-emerald-950'
              : skipped
                ? 'border-line bg-surface-2 text-faint'
                : 'border-faint text-transparent'
          }`}
        >
          {skipped ? <SkipForward className="size-5" aria-hidden /> : <Check className="size-5" strokeWidth={3} aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${skipped ? 'text-faint line-through' : ''}`}>
            <span className="font-semibold">{supplement.name}</span>
            <span className={`text-sm ${skipped ? '' : 'text-muted'}`}>{dose}</span>
          </span>
          {(supplement.intake_notes || schedule.training_day_only || lowStock || skipped) && (
            <span className="mt-1 flex flex-wrap items-center gap-1.5">
              {skipped && <Badge>Übersprungen</Badge>}
              {schedule.training_day_only && <Badge tone="primary">Trainingstag</Badge>}
              {lowStock && <Badge tone="warning">Bestand niedrig</Badge>}
              {supplement.intake_notes && !skipped && (
                <span className="line-clamp-1 text-xs text-muted">{supplement.intake_notes}</span>
              )}
            </span>
          )}
        </span>
      </button>
      {!readOnly && !taken && (
        <button
          type="button"
          onClick={onToggleSkipped}
          aria-label={skipped ? `Überspringen von ${supplement.name} rückgängig machen` : `${supplement.name} überspringen`}
          title={skipped ? 'Rückgängig' : 'Überspringen'}
          className="flex w-12 shrink-0 items-center justify-center rounded-r-2xl border-l border-line/70 text-faint transition-colors hover:bg-surface-2 hover:text-ink"
        >
          {skipped ? <Undo2 className="size-5" aria-hidden /> : <SkipForward className="size-5" aria-hidden />}
        </button>
      )}
    </li>
  );
}
