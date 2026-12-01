import { createContext } from 'react';
import type { AppData, BackupData, ScheduleDraft, Supplement, SupplementDraft } from '../types/supplement';
import type { IntakeStatus } from '../lib/intake';

export interface AppDataContextValue {
  data: AppData;
  ready: boolean;
  storageError: string | null;
  createSupplement(draft: SupplementDraft, schedules: ScheduleDraft[]): Promise<Supplement>;
  updateSupplement(id: string, draft: SupplementDraft, schedules: ScheduleDraft[]): Promise<void>;
  setSupplementActive(id: string, active: boolean): Promise<void>;
  deleteSupplement(id: string): Promise<void>;
  setIntakeStatus(scheduleId: string, date: string, status: IntakeStatus): Promise<void>;
  setTrainingDay(date: string, active: boolean): Promise<void>;
  exportBackup(): Promise<BackupData>;
  replaceAll(data: AppData): Promise<void>;
  resetAll(): Promise<void>;
  dismissStorageError(): void;
}

export const AppDataContext = createContext<AppDataContextValue | null>(null);
