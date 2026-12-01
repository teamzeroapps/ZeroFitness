import type {
  AppData,
  BackupData,
  IntakeLog,
  IntakeSchedule,
  Supplement,
  SupplementCategory,
  TimeSlot,
} from '../../types/supplement';

const CATEGORIES: readonly SupplementCategory[] = ['performance', 'health', 'recovery', 'focus'];
const TIME_SLOTS: readonly TimeSlot[] = ['morning', 'pre_workout', 'post_workout', 'evening'];
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isSupplement(value: unknown): value is Supplement {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.name) &&
    isNullableString(value.brand) &&
    isString(value.category) &&
    CATEGORIES.includes(value.category as SupplementCategory) &&
    isFiniteNumber(value.dosage_amount) &&
    isString(value.dosage_unit) &&
    isString(value.function_summary) &&
    isString(value.side_effects) &&
    isNullableString(value.interactions) &&
    isNullableString(value.intake_notes) &&
    (value.stock_remaining === null || isFiniteNumber(value.stock_remaining)) &&
    typeof value.is_active === 'boolean' &&
    isString(value.created_at)
  );
}

function isSchedule(value: unknown): value is IntakeSchedule {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.supplement_id) &&
    isString(value.time_slot) &&
    TIME_SLOTS.includes(value.time_slot as TimeSlot) &&
    isFiniteNumber(value.dose_multiplier) &&
    typeof value.training_day_only === 'boolean'
  );
}

function isLog(value: unknown): value is IntakeLog {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.supplement_id) &&
    isString(value.schedule_id) &&
    isString(value.date) &&
    DATE_KEY.test(value.date) &&
    isNullableString(value.taken_at) &&
    typeof value.skipped === 'boolean'
  );
}

export function createEmptyData(): AppData {
  return { supplements: [], schedules: [], logs: [], training_days: [] };
}

export function isAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false;
  return (
    Array.isArray(value.supplements) &&
    value.supplements.every(isSupplement) &&
    Array.isArray(value.schedules) &&
    value.schedules.every(isSchedule) &&
    Array.isArray(value.logs) &&
    value.logs.every(isLog) &&
    Array.isArray(value.training_days) &&
    value.training_days.every((d) => isString(d) && DATE_KEY.test(d))
  );
}

export function parseBackup(text: string): AppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Die Datei enthält kein gültiges JSON.');
  }
  if (!isRecord(parsed) || parsed.app !== 'zerofitness') {
    throw new Error('Die Datei ist kein ZeroFitness-Backup.');
  }
  if (parsed.version !== 1) {
    throw new Error('Diese Backup-Version wird nicht unterstützt.');
  }
  if (!isAppData(parsed)) {
    throw new Error('Das Backup ist unvollständig oder beschädigt.');
  }
  const supplementIds = new Set(parsed.supplements.map((s) => s.id));
  const schedules = parsed.schedules.filter((s) => supplementIds.has(s.supplement_id));
  const scheduleIds = new Set(schedules.map((s) => s.id));
  return {
    supplements: parsed.supplements,
    schedules,
    logs: parsed.logs.filter((l) => scheduleIds.has(l.schedule_id)),
    training_days: [...new Set(parsed.training_days)].sort(),
  };
}

export function backupFileName(date: string): string {
  return `zerofitness-backup-${date}.json`;
}

export function serializeBackup(backup: BackupData): string {
  return JSON.stringify(backup, null, 2);
}

export function withFreshIds(data: AppData): AppData {
  const supplementIds = new Map(data.supplements.map((s) => [s.id, crypto.randomUUID()]));
  const scheduleIds = new Map(data.schedules.map((s) => [s.id, crypto.randomUUID()]));
  const schedules = data.schedules
    .filter((s) => supplementIds.has(s.supplement_id))
    .map((s) => ({ ...s, id: scheduleIds.get(s.id) as string, supplement_id: supplementIds.get(s.supplement_id) as string }));
  const logs = data.logs
    .filter((l) => scheduleIds.has(l.schedule_id) && supplementIds.has(l.supplement_id))
    .map((l) => ({
      ...l,
      id: crypto.randomUUID(),
      schedule_id: scheduleIds.get(l.schedule_id) as string,
      supplement_id: supplementIds.get(l.supplement_id) as string,
    }));
  return {
    supplements: data.supplements.map((s) => ({ ...s, id: supplementIds.get(s.id) as string })),
    schedules,
    logs,
    training_days: data.training_days,
  };
}
