import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import type { AppData, BackupData, IntakeLog, IntakeSchedule, Supplement, SupplementCategory, TimeSlot } from '../../types/supplement';
import type { StorageAdapter } from './StorageAdapter';

const PAGE_SIZE = 1000;
const WRITE_CHUNK = 500;
const MISSING_TABLE = 'PGRST205';

type Row = Record<string, unknown>;

const SUPPLEMENT_COLUMNS =
  'id,name,brand,category,dosage_amount,dosage_unit,function_summary,side_effects,interactions,intake_notes,stock_remaining,is_active,created_at';
const SCHEDULE_COLUMNS = 'id,supplement_id,time_slot,dose_multiplier,training_day_only';
const LOG_COLUMNS = 'id,supplement_id,schedule_id,date,taken_at,skipped';

export class SupabaseStorageError extends Error {
  constructor(operation: string, cause: PostgrestError) {
    super(`${operation}: ${cause.message}`);
    this.name = 'SupabaseStorageError';
  }
}

function toNullableString(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function toNullableNumber(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function mapSupplement(row: Row): Supplement {
  return {
    id: String(row.id),
    name: String(row.name),
    brand: toNullableString(row.brand),
    category: row.category as SupplementCategory,
    dosage_amount: Number(row.dosage_amount),
    dosage_unit: String(row.dosage_unit),
    function_summary: String(row.function_summary ?? ''),
    side_effects: String(row.side_effects ?? ''),
    interactions: toNullableString(row.interactions),
    intake_notes: toNullableString(row.intake_notes),
    stock_remaining: toNullableNumber(row.stock_remaining),
    is_active: Boolean(row.is_active),
    created_at: new Date(String(row.created_at)).toISOString(),
  };
}

function mapSchedule(row: Row): IntakeSchedule {
  return {
    id: String(row.id),
    supplement_id: String(row.supplement_id),
    time_slot: row.time_slot as TimeSlot,
    dose_multiplier: Number(row.dose_multiplier),
    training_day_only: Boolean(row.training_day_only),
  };
}

function mapLog(row: Row): IntakeLog {
  return {
    id: String(row.id),
    supplement_id: String(row.supplement_id),
    schedule_id: String(row.schedule_id),
    date: String(row.date),
    taken_at: row.taken_at ? new Date(String(row.taken_at)).toISOString() : null,
    skipped: Boolean(row.skipped),
  };
}

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

export class SupabaseAdapter implements StorageAdapter {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  private check(operation: string, error: PostgrestError | null): void {
    if (error) throw new SupabaseStorageError(operation, error);
  }

  private async fetchAll(table: string, columns: string, orderBy: string): Promise<Row[]> {
    const rows: Row[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await this.client
        .from(table)
        .select(columns)
        .eq('user_id', this.userId)
        .order(orderBy, { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      this.check(`Laden von ${table}`, error);
      const page = (data ?? []) as unknown as Row[];
      rows.push(...page);
      if (page.length < PAGE_SIZE) return rows;
    }
  }

  private async fetchTrainingDays(): Promise<string[]> {
    const days: string[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await this.client
        .from('training_days')
        .select('date')
        .eq('user_id', this.userId)
        .order('date', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (error?.code === MISSING_TABLE) return days;
      this.check('Laden der Trainingstage', error);
      const page = (data ?? []) as { date: string }[];
      days.push(...page.map((row) => String(row.date)));
      if (page.length < PAGE_SIZE) return days;
    }
  }

  private withUser<T extends object>(items: T[]): (T & { user_id: string })[] {
    return items.map((item) => ({ ...item, user_id: this.userId }));
  }

  private async upsertRows(table: string, rows: object[], operation: string): Promise<void> {
    for (const part of chunk(rows, WRITE_CHUNK)) {
      const { error } = await this.client.from(table).upsert(part, { onConflict: 'id' });
      this.check(operation, error);
    }
  }

  private async upsertTrainingDays(dates: string[]): Promise<void> {
    for (const part of chunk(dates, WRITE_CHUNK)) {
      const { error } = await this.client
        .from('training_days')
        .upsert(part.map((date) => ({ user_id: this.userId, date })), { onConflict: 'user_id,date', ignoreDuplicates: true });
      this.check('Speichern der Trainingstage', error);
    }
  }

  async loadAll(): Promise<AppData> {
    const [supplements, schedules, logs, trainingDays] = await Promise.all([
      this.fetchAll('supplements', SUPPLEMENT_COLUMNS, 'created_at'),
      this.fetchAll('intake_schedules', SCHEDULE_COLUMNS, 'id'),
      this.fetchAll('intake_logs', LOG_COLUMNS, 'date'),
      this.fetchTrainingDays(),
    ]);
    return {
      supplements: supplements.map(mapSupplement),
      schedules: schedules.map(mapSchedule),
      logs: logs.map(mapLog),
      training_days: trainingDays,
    };
  }

  async upsertSupplement(supplement: Supplement): Promise<void> {
    await this.upsertRows('supplements', this.withUser([supplement]), 'Speichern des Supplements');
  }

  async deleteSupplement(id: string): Promise<void> {
    const { error } = await this.client.from('supplements').delete().eq('user_id', this.userId).eq('id', id);
    this.check('Löschen des Supplements', error);
  }

  async upsertSchedules(schedules: IntakeSchedule[]): Promise<void> {
    if (schedules.length === 0) return;
    await this.upsertRows('intake_schedules', this.withUser(schedules), 'Speichern der Einnahmezeiten');
  }

  async deleteSchedules(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await this.client.from('intake_schedules').delete().eq('user_id', this.userId).in('id', ids);
    this.check('Löschen der Einnahmezeiten', error);
  }

  async upsertLog(log: IntakeLog): Promise<void> {
    await this.upsertRows('intake_logs', this.withUser([log]), 'Speichern der Einnahme');
  }

  async setTrainingDay(date: string, active: boolean): Promise<void> {
    if (active) {
      await this.upsertTrainingDays([date]);
      return;
    }
    const { error } = await this.client.from('training_days').delete().eq('user_id', this.userId).eq('date', date);
    this.check('Speichern des Trainingstags', error);
  }

  async exportBackup(): Promise<BackupData> {
    return { app: 'zerofitness', version: 1, exported_at: new Date().toISOString(), ...(await this.loadAll()) };
  }

  async mergeAll(data: AppData): Promise<void> {
    await this.upsertRows('supplements', this.withUser(data.supplements), 'Übertragen der Supplements');
    await this.upsertRows('intake_schedules', this.withUser(data.schedules), 'Übertragen der Einnahmezeiten');
    await this.upsertRows('intake_logs', this.withUser(data.logs), 'Übertragen des Verlaufs');
    if (data.training_days.length > 0) await this.upsertTrainingDays(data.training_days);
  }

  async replaceAll(data: AppData): Promise<void> {
    await this.clear();
    await this.mergeAll(data);
  }

  async clear(): Promise<void> {
    const { error } = await this.client.from('supplements').delete().eq('user_id', this.userId);
    this.check('Löschen der Daten', error);
    const { error: dayError } = await this.client.from('training_days').delete().eq('user_id', this.userId);
    if (dayError?.code !== MISSING_TABLE) this.check('Löschen der Trainingstage', dayError);
  }
}
