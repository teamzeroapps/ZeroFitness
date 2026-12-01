export type SupplementCategory = 'performance' | 'health' | 'recovery' | 'focus';

export type TimeSlot = 'morning' | 'pre_workout' | 'post_workout' | 'evening';

export interface Supplement {
  id: string;
  name: string;
  brand: string | null;
  category: SupplementCategory;
  dosage_amount: number;
  dosage_unit: string;
  function_summary: string;
  side_effects: string;
  interactions: string | null;
  intake_notes: string | null;
  stock_remaining: number | null;
  is_active: boolean;
  created_at: string;
}

export interface IntakeSchedule {
  id: string;
  supplement_id: string;
  time_slot: TimeSlot;
  dose_multiplier: number;
  training_day_only: boolean;
}

export interface IntakeLog {
  id: string;
  supplement_id: string;
  schedule_id: string;
  date: string;
  taken_at: string | null;
  skipped: boolean;
}

export type SupplementDraft = Omit<Supplement, 'id' | 'created_at'>;

export type ScheduleDraft = Pick<IntakeSchedule, 'time_slot' | 'dose_multiplier' | 'training_day_only'>;

export interface AppData {
  supplements: Supplement[];
  schedules: IntakeSchedule[];
  logs: IntakeLog[];
  training_days: string[];
}

export interface BackupData extends AppData {
  app: 'zerofitness';
  version: 1;
  exported_at: string;
}
