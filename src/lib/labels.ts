import type { LucideIcon } from 'lucide-react';
import { BatteryCharging, Brain, Dumbbell, HeartPulse, Moon, ShieldCheck, Sunrise, Zap } from 'lucide-react';
import type { SupplementCategory, TimeSlot } from '../types/supplement';

export const TIME_SLOTS: readonly TimeSlot[] = ['morning', 'pre_workout', 'post_workout', 'evening'];

export const CATEGORIES: readonly SupplementCategory[] = ['performance', 'health', 'recovery', 'focus'];

export const TIME_SLOT_META: Record<TimeSlot, { label: string; icon: LucideIcon }> = {
  morning: { label: 'Morgens', icon: Sunrise },
  pre_workout: { label: 'Pre-Workout', icon: Dumbbell },
  post_workout: { label: 'Post-Workout', icon: HeartPulse },
  evening: { label: 'Abends', icon: Moon },
};

export const CATEGORY_META: Record<SupplementCategory, { label: string; icon: LucideIcon }> = {
  performance: { label: 'Leistung', icon: Zap },
  health: { label: 'Gesundheit', icon: ShieldCheck },
  recovery: { label: 'Regeneration', icon: BatteryCharging },
  focus: { label: 'Fokus', icon: Brain },
};

export const DOSAGE_UNITS: readonly string[] = ['g', 'mg', 'µg', 'IE', 'Kapseln', 'Tabletten', 'Tropfen', 'Scoop', 'ml'];

const numberFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatAmount(value: number, unit: string): string {
  return `${formatNumber(value)} ${unit}`;
}

export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)} %`;
}

export function formatDays(days: number): string {
  return days === 1 ? '1 Tag' : `${formatNumber(days)} Tage`;
}

export const CATEGORY_COLORS: Record<SupplementCategory, string> = {
  performance: '#8b5cf6',
  health: '#34d399',
  recovery: '#22d3ee',
  focus: '#fbbf24',
};

const COMPACT_UNITS: Record<string, string> = {
  g: 'g',
  mg: 'mg',
  'µg': 'µg',
  ml: 'ml',
  kapseln: 'Kaps.',
  kapsel: 'Kaps.',
  tabletten: 'Tabl.',
  tablette: 'Tabl.',
  tropfen: 'Tr.',
  scoop: 'Scoop',
  ie: 'IE',
};

export function formatCompactDose(amount: number, unit: string): string {
  const key = unit.trim().toLowerCase();
  const short = COMPACT_UNITS[key] ?? unit.trim();
  const attached = key === 'g' || key === 'mg' || key === 'µg' || key === 'ml';
  return attached ? `${formatNumber(amount)}${short}` : `${formatNumber(amount)} ${short}`;
}
