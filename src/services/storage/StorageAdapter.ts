import type { AppData, BackupData, IntakeLog, IntakeSchedule, Supplement } from '../../types/supplement';

export interface StorageAdapter {
  loadAll(): Promise<AppData>;
  upsertSupplement(supplement: Supplement): Promise<void>;
  deleteSupplement(id: string): Promise<void>;
  upsertSchedules(schedules: IntakeSchedule[]): Promise<void>;
  deleteSchedules(ids: string[]): Promise<void>;
  upsertLog(log: IntakeLog): Promise<void>;
  setTrainingDay(date: string, active: boolean): Promise<void>;
  exportBackup(): Promise<BackupData>;
  replaceAll(data: AppData): Promise<void>;
  clear(): Promise<void>;
}
