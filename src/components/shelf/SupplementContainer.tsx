import type { CSSProperties } from 'react';
import { Pause, TriangleExclamationPoint } from 'lucide-react';
import type { IntakeSchedule, Supplement } from '../../types/supplement';
import { CATEGORY_COLORS, TIME_SLOTS, TIME_SLOT_META, formatAmount, formatCompactDose, formatDays } from '../../lib/labels';
import { isLowStock, rangeInDays } from '../../lib/intake';

export type ContainerShape = 'tub' | 'bottle' | 'dropper';

export const FILL_REFERENCE_DAYS = 60;

const TUB_UNITS = new Set(['g', 'kg', 'scoop', 'portion', 'portionen', 'messlöffel']);
const DROPPER_UNITS = new Set(['tropfen', 'ml']);

export function containerShape(unit: string): ContainerShape {
  const key = unit.trim().toLowerCase();
  if (DROPPER_UNITS.has(key)) return 'dropper';
  if (TUB_UNITS.has(key)) return 'tub';
  return 'bottle';
}

export const SHAPE_SIZE: Record<ContainerShape, string> = {
  tub: 'w-[88%] max-w-[150px] h-40 sm:h-44',
  bottle: 'w-[66%] max-w-[112px] h-44 sm:h-48',
  dropper: 'w-[50%] max-w-[84px] h-36 sm:h-40',
};

const BODY_SHADING =
  'linear-gradient(90deg, rgba(0,0,0,0.5) 0%, rgba(255,255,255,0.07) 18%, rgba(255,255,255,0.03) 40%, rgba(0,0,0,0.12) 70%, rgba(0,0,0,0.55) 100%)';
const CAP_SHADING = 'linear-gradient(90deg, #171a20 0%, #353b47 22%, #2a2f39 55%, #15181d 100%)';
const CAP_RIBS = 'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 2px, rgba(0,0,0,0.25) 2px 5px)';
const METAL = 'linear-gradient(90deg, #3a3f4a 0%, #9aa1ad 30%, #5b616d 60%, #2b2f37 100%)';

function Closure({ shape }: { shape: ContainerShape }) {
  if (shape === 'tub') {
    return (
      <div
        className="relative z-10 h-[13%] w-[106%] rounded-t-lg rounded-b-[3px] border border-white/[0.06] border-b-(--accent)/60"
        style={{ backgroundImage: CAP_SHADING }}
      >
        <div className="absolute inset-x-[6%] top-[22%] h-px bg-white/10" />
      </div>
    );
  }
  if (shape === 'bottle') {
    return (
      <>
        <div
          className="relative z-10 h-[11%] w-[60%] rounded-t-md rounded-b-[2px] border border-white/[0.06]"
          style={{ backgroundImage: `${CAP_RIBS}, ${CAP_SHADING}` }}
        />
        <div className="h-[3%] w-[52%] bg-[#15181e]" />
        <div className="h-[7%] w-full rounded-t-[45%] bg-[#1e222b]" style={{ backgroundImage: BODY_SHADING }} />
      </>
    );
  }
  return (
    <>
      <div className="relative z-10 h-[15%] w-[44%] rounded-t-full rounded-b-md bg-[#262a33]" style={{ backgroundImage: CAP_SHADING }}>
        <div className="absolute top-[18%] left-[22%] h-[35%] w-[16%] rounded-full bg-white/10" />
      </div>
      <div className="h-[7%] w-[62%] rounded-[3px]" style={{ backgroundImage: METAL }} />
      <div className="h-[4%] w-[40%] bg-[#1e222b]" style={{ backgroundImage: BODY_SHADING }} />
    </>
  );
}

function bodyRadius(shape: ContainerShape): string {
  if (shape === 'tub') return 'rounded-t-[4px] rounded-b-2xl';
  if (shape === 'bottle') return 'rounded-b-xl';
  return 'rounded-t-[28%] rounded-b-xl';
}

interface SupplementContainerProps {
  supplement: Supplement;
  schedules: IntakeSchedule[];
  trainingFrequency: number;
  onOpen(): void;
}

export function SupplementContainer({ supplement, schedules, trainingFrequency, onOpen }: SupplementContainerProps) {
  const shape = containerShape(supplement.dosage_unit);
  const accent = CATEGORY_COLORS[supplement.category];
  const range = rangeInDays(supplement, schedules, trainingFrequency);
  const low = isLowStock(supplement, schedules, trainingFrequency);
  const hasStock = supplement.stock_remaining !== null;
  const fill = !hasStock
    ? 0
    : range === null
      ? (supplement.stock_remaining ?? 0) > 0
        ? 1
        : 0
      : Math.min(1, range / FILL_REFERENCE_DAYS);
  const slots = TIME_SLOTS.filter((slot) => schedules.some((s) => s.time_slot === slot));
  const narrow = shape === 'dropper';
  const paused = !supplement.is_active;

  const details = [
    formatAmount(supplement.dosage_amount, supplement.dosage_unit),
    paused ? 'pausiert' : 'aktiv',
    hasStock ? `Bestand ${formatAmount(supplement.stock_remaining ?? 0, supplement.dosage_unit)}` : null,
    range !== null ? `reicht ca. ${formatDays(range)}` : null,
    low ? 'Bestand niedrig' : null,
  ].filter(Boolean);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${supplement.name}: ${details.join(', ')}`}
      title={details.join(' · ')}
      style={{ '--accent': accent } as CSSProperties}
      className={`group relative flex w-full flex-col items-center justify-end outline-none ${
        paused ? 'z-0 -translate-y-2.5 scale-[0.9] opacity-45 saturate-[0.4]' : 'z-10'
      } origin-bottom transition-[opacity,filter] duration-300 hover:opacity-100 hover:saturate-100 focus-visible:opacity-100`}
    >
      <div
        className={`relative flex flex-col items-center transition-transform duration-300 ease-out group-hover:-translate-y-2 group-focus-visible:-translate-y-2 group-active:-translate-y-1 ${
          SHAPE_SIZE[shape]
        } ${low ? 'drop-shadow-[0_0_14px_rgba(251,191,36,0.38)]' : ''}`}
      >
        <Closure shape={shape} />
        <div
          className={`relative w-full flex-1 overflow-hidden border border-white/[0.05] bg-[#1e222b] ${bodyRadius(shape)} ${
            low ? 'ring-1 ring-amber-400/50' : ''
          } group-focus-visible:ring-2 group-focus-visible:ring-primary-hover`}
        >
          <div
            className={`absolute top-[10%] bottom-[10%] left-[9%] flex flex-col justify-between overflow-hidden rounded-md border border-(--accent)/35 bg-(--accent)/12 ${
              narrow ? 'right-[9%] py-1.5 pr-1 pl-2' : 'right-[17%] py-2 pr-1.5 pl-3'
            }`}
          >
            <span className="absolute inset-y-0 left-0 w-1 bg-(--accent)" aria-hidden />
            <div className="min-w-0">
              <p
                className={`font-semibold text-ink ${
                  narrow ? 'line-clamp-4 text-[9px] leading-[1.15]' : 'line-clamp-3 text-[11px] leading-tight sm:text-xs'
                }`}
              >
                {supplement.name}
              </p>
              {supplement.brand && !narrow && <p className="mt-0.5 truncate text-[9px] text-muted">{supplement.brand}</p>}
            </div>
            <div className="space-y-1">
              <span
                className={`inline-block rounded bg-(--accent) font-bold whitespace-nowrap text-on-primary ${
                  narrow ? 'px-1 py-px text-[8px]' : 'px-1.5 py-0.5 text-[10px]'
                }`}
              >
                {formatCompactDose(supplement.dosage_amount, supplement.dosage_unit)}
              </span>
              <SlotIndicators slots={slots} narrow={narrow} />
            </div>
          </div>

          {hasStock && !narrow && (
            <div
              className="absolute top-[10%] right-[6%] bottom-[10%] w-[5px] overflow-hidden rounded-full bg-white/[0.07]"
              role="meter"
              aria-label="Füllstand"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(fill * 100)}
            >
              <div
                className={`absolute inset-x-0 bottom-0 rounded-full transition-[height] duration-500 ${
                  low ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]' : 'bg-(--accent)/70'
                }`}
                style={{ height: `${Math.max(fill > 0 ? 6 : 0, Math.round(fill * 100))}%` }}
              />
            </div>
          )}

          {hasStock && narrow && (
            <div className="absolute inset-x-0 bottom-0 bg-white/[0.04]" style={{ height: `${Math.round(fill * 100)}%` }} aria-hidden>
              <div className={`h-px w-full ${low ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]' : 'bg-(--accent)/60'}`} />
            </div>
          )}

          <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: BODY_SHADING }} aria-hidden />
          <div className="pointer-events-none absolute top-[6%] bottom-[6%] left-[13%] w-[5%] rounded-full bg-white/[0.07] blur-[1.5px]" aria-hidden />

          {low && (
            <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow-[0_0_10px_rgba(251,191,36,0.7)]">
              <TriangleExclamationPoint className="size-3" strokeWidth={2.5} aria-hidden />
            </span>
          )}
          {paused && (
            <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-surface-2 text-muted">
              <Pause className="size-3" aria-hidden />
            </span>
          )}
        </div>
      </div>
      <ContainerShadow shape={shape} />
    </button>
  );
}

function SlotIndicators({ slots, narrow }: { slots: readonly (typeof TIME_SLOTS)[number][]; narrow: boolean }) {
  if (slots.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-0.5 text-(--accent)">
      {slots.map((slot) => {
        const { icon: Icon, label } = TIME_SLOT_META[slot];
        return (
          <span key={slot} title={label}>
            <Icon className={narrow ? 'size-2.5' : 'size-3'} aria-hidden />
          </span>
        );
      })}
    </div>
  );
}

export function ContainerShadow({ shape }: { shape: ContainerShape }) {
  return (
    <span
      className={`pointer-events-none absolute -bottom-1 left-1/2 -z-10 h-3 -translate-x-1/2 rounded-[50%] bg-black/75 blur-md transition-all duration-300 group-hover:scale-x-90 group-hover:opacity-50 ${SHADOW_SIZE[shape]}`}
      aria-hidden
    />
  );
}

const SHADOW_SIZE: Record<ContainerShape, string> = {
  tub: 'w-[80%] max-w-[136px]',
  bottle: 'w-[60%] max-w-[100px]',
  dropper: 'w-[46%] max-w-[76px]',
};
