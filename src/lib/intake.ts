import type { AppData, IntakeLog, IntakeSchedule, Supplement } from '../types/supplement';
import { addDays, dateKeyFromIso } from './dates';

export type IntakeStatus = 'open' | 'taken' | 'skipped';

export const STREAK_THRESHOLD = 0.8;
export const LOW_STOCK_DAYS = 7;
const DEFAULT_TRAINING_FREQUENCY = 3 / 7;
const FREQUENCY_WINDOW_DAYS = 28;

export interface DataIndex {
  supplementById: Map<string, Supplement>;
  schedulesBySupplement: Map<string, IntakeSchedule[]>;
  logByKey: Map<string, IntakeLog>;
  trainingDays: Set<string>;
}

export interface DueItem {
  schedule: IntakeSchedule;
  supplement: Supplement;
  log: IntakeLog | undefined;
  status: IntakeStatus;
}

export interface DayStats {
  due: number;
  taken: number;
  skipped: number;
  ratio: number | null;
}

export interface DaySeriesEntry {
  date: string;
  stats: DayStats;
}

export function logKey(scheduleId: string, date: string): string {
  return `${scheduleId}|${date}`;
}

export function buildIndex(data: AppData): DataIndex {
  const supplementById = new Map(data.supplements.map((s) => [s.id, s]));
  const schedulesBySupplement = new Map<string, IntakeSchedule[]>();
  for (const schedule of data.schedules) {
    const list = schedulesBySupplement.get(schedule.supplement_id);
    if (list) list.push(schedule);
    else schedulesBySupplement.set(schedule.supplement_id, [schedule]);
  }
  const logByKey = new Map(data.logs.map((l) => [logKey(l.schedule_id, l.date), l]));
  return { supplementById, schedulesBySupplement, logByKey, trainingDays: new Set(data.training_days) };
}

export function statusOf(log: IntakeLog | undefined): IntakeStatus {
  if (!log) return 'open';
  if (log.skipped) return 'skipped';
  return log.taken_at ? 'taken' : 'open';
}

export function dueItems(data: AppData, index: DataIndex, date: string, includeTrainingOnly: boolean): DueItem[] {
  const items: DueItem[] = [];
  for (const schedule of data.schedules) {
    const supplement = index.supplementById.get(schedule.supplement_id);
    if (!supplement || !supplement.is_active) continue;
    if (dateKeyFromIso(supplement.created_at) > date) continue;
    if (schedule.training_day_only && !includeTrainingOnly) continue;
    const log = index.logByKey.get(logKey(schedule.id, date));
    items.push({ schedule, supplement, log, status: statusOf(log) });
  }
  return items;
}

export function dayStats(data: AppData, index: DataIndex, date: string): DayStats {
  const items = dueItems(data, index, date, index.trainingDays.has(date));
  const taken = items.filter((i) => i.status === 'taken').length;
  const skipped = items.filter((i) => i.status === 'skipped').length;
  const relevant = items.length - skipped;
  return { due: items.length, taken, skipped, ratio: relevant > 0 ? taken / relevant : null };
}

export function adherenceSeries(data: AppData, index: DataIndex, endDate: string, days: number): DaySeriesEntry[] {
  const series: DaySeriesEntry[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = addDays(endDate, -offset);
    series.push({ date, stats: dayStats(data, index, date) });
  }
  return series;
}

export function averageRatio(series: DaySeriesEntry[]): number | null {
  const ratios = series.map((e) => e.stats.ratio).filter((r): r is number => r !== null);
  if (ratios.length === 0) return null;
  return ratios.reduce((sum, r) => sum + r, 0) / ratios.length;
}

export function currentStreak(data: AppData, index: DataIndex, today: string): number {
  if (data.supplements.length === 0) return 0;
  const earliest = data.supplements.map((s) => dateKeyFromIso(s.created_at)).sort()[0];
  let streak = 0;
  let date = today;
  while (date >= earliest) {
    const { ratio } = dayStats(data, index, date);
    if (ratio !== null) {
      if (ratio >= STREAK_THRESHOLD) streak += 1;
      else if (date !== today) break;
    }
    date = addDays(date, -1);
  }
  return streak;
}

export function trainingFrequency(index: DataIndex, today: string): number {
  let count = 0;
  for (let offset = 0; offset < FREQUENCY_WINDOW_DAYS; offset += 1) {
    if (index.trainingDays.has(addDays(today, -offset))) count += 1;
  }
  return count === 0 ? DEFAULT_TRAINING_FREQUENCY : count / FREQUENCY_WINDOW_DAYS;
}

export function doseFor(supplement: Supplement, schedule: IntakeSchedule): number {
  return supplement.dosage_amount * schedule.dose_multiplier;
}

export function dailyConsumption(supplement: Supplement, schedules: IntakeSchedule[], frequency: number): number {
  return schedules.reduce(
    (sum, schedule) => sum + doseFor(supplement, schedule) * (schedule.training_day_only ? frequency : 1),
    0,
  );
}

export function rangeInDays(supplement: Supplement, schedules: IntakeSchedule[], frequency: number): number | null {
  if (supplement.stock_remaining === null) return null;
  const consumption = dailyConsumption(supplement, schedules, frequency);
  if (consumption <= 0) return null;
  return Math.floor(supplement.stock_remaining / consumption);
}

export function isLowStock(supplement: Supplement, schedules: IntakeSchedule[], frequency: number): boolean {
  if (supplement.stock_remaining === null) return false;
  if (supplement.stock_remaining <= 0) return true;
  const range = rangeInDays(supplement, schedules, frequency);
  return range !== null && range <= LOW_STOCK_DAYS;
}

export function roundAmount(value: number): number {
  return Math.round(value * 1000) / 1000;
}
