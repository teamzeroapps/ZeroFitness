import type { AppData, BackupData, IntakeLog, IntakeSchedule, Supplement } from '../../types/supplement';
import type { StorageAdapter } from './StorageAdapter';
import { createEmptyData, isAppData } from './backup';

const STORAGE_KEY = 'zerofitness:data:v1';

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const index = list.findIndex((entry) => entry.id === item.id);
  if (index === -1) return [...list, item];
  const next = list.slice();
  next[index] = item;
  return next;
}

export class LocalStorageAdapter implements StorageAdapter {
  private read(): AppData {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyData();
    try {
      const parsed: unknown = JSON.parse(raw);
      return isAppData(parsed) ? parsed : createEmptyData();
    } catch {
      return createEmptyData();
    }
  }

  private write(data: AppData): void {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  private update(mutate: (data: AppData) => AppData): void {
    this.write(mutate(this.read()));
  }

  async loadAll(): Promise<AppData> {
    return this.read();
  }

  async upsertSupplement(supplement: Supplement): Promise<void> {
    this.update((data) => ({ ...data, supplements: upsertById(data.supplements, supplement) }));
  }

  async deleteSupplement(id: string): Promise<void> {
    this.update((data) => ({
      ...data,
      supplements: data.supplements.filter((s) => s.id !== id),
      schedules: data.schedules.filter((s) => s.supplement_id !== id),
      logs: data.logs.filter((l) => l.supplement_id !== id),
    }));
  }

  async upsertSchedules(schedules: IntakeSchedule[]): Promise<void> {
    this.update((data) => ({
      ...data,
      schedules: schedules.reduce((list, schedule) => upsertById(list, schedule), data.schedules),
    }));
  }

  async deleteSchedules(ids: string[]): Promise<void> {
    const removed = new Set(ids);
    this.update((data) => ({
      ...data,
      schedules: data.schedules.filter((s) => !removed.has(s.id)),
      logs: data.logs.filter((l) => !removed.has(l.schedule_id)),
    }));
  }

  async upsertLog(log: IntakeLog): Promise<void> {
    this.update((data) => ({ ...data, logs: upsertById(data.logs, log) }));
  }

  async setTrainingDay(date: string, active: boolean): Promise<void> {
    this.update((data) => {
      const days = new Set(data.training_days);
      if (active) days.add(date);
      else days.delete(date);
      return { ...data, training_days: [...days].sort() };
    });
  }

  async exportBackup(): Promise<BackupData> {
    return {
      app: 'zerofitness',
      version: 1,
      exported_at: new Date().toISOString(),
      ...this.read(),
    };
  }

  async replaceAll(data: AppData): Promise<void> {
    this.write({
      supplements: data.supplements,
      schedules: data.schedules,
      logs: data.logs,
      training_days: data.training_days,
    });
  }

  async clear(): Promise<void> {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}
