import type { AppData, IntakeLog, IntakeSchedule, Supplement } from '../types/supplement';
import { addDays, parseDateKey } from '../lib/dates';
import { PRESETS } from './presets';

interface DemoEntry {
  preset_id: string;
  brand: string | null;
  stock_remaining: number | null;
  is_active: boolean;
}

const DEMO_ENTRIES: readonly DemoEntry[] = [
  { preset_id: 'creatine-monohydrate', brand: null, stock_remaining: 310, is_active: true },
  { preset_id: 'vitamin-d3-k2', brand: null, stock_remaining: 48, is_active: true },
  { preset_id: 'magnesium-bisglycinate', brand: null, stock_remaining: 10, is_active: true },
  { preset_id: 'omega-3', brand: null, stock_remaining: 84, is_active: true },
  { preset_id: 'whey-isolate', brand: null, stock_remaining: 22, is_active: true },
  { preset_id: 'electrolytes', brand: null, stock_remaining: null, is_active: true },
  { preset_id: 'caffeine', brand: null, stock_remaining: 30, is_active: false },
];

const TRAINING_WEEKDAYS = new Set([1, 3, 5]);
const HISTORY_DAYS = 35;

function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function createDemoData(today: string): AppData {
  const random = createRandom(20261201);
  const startDate = addDays(today, -HISTORY_DAYS);
  const createdAt = parseDateKey(startDate).toISOString();

  const supplements: Supplement[] = [];
  const schedules: IntakeSchedule[] = [];

  for (const entry of DEMO_ENTRIES) {
    const preset = PRESETS.find((p) => p.preset_id === entry.preset_id);
    if (!preset) continue;
    const supplement: Supplement = {
      id: crypto.randomUUID(),
      name: preset.name,
      brand: entry.brand,
      category: preset.category,
      dosage_amount: preset.dosage_amount,
      dosage_unit: preset.dosage_unit,
      function_summary: preset.function_summary,
      side_effects: preset.side_effects,
      interactions: preset.interactions,
      intake_notes: preset.intake_notes,
      stock_remaining: entry.stock_remaining,
      is_active: entry.is_active,
      created_at: createdAt,
    };
    supplements.push(supplement);
    for (const draft of preset.schedules) {
      schedules.push({ id: crypto.randomUUID(), supplement_id: supplement.id, ...draft });
    }
  }

  const trainingDays: string[] = [];
  for (let offset = HISTORY_DAYS; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    if (TRAINING_WEEKDAYS.has(parseDateKey(date).getDay())) trainingDays.push(date);
  }
  const trainingSet = new Set(trainingDays);
  const activeIds = new Set(supplements.filter((s) => s.is_active).map((s) => s.id));

  const logs: IntakeLog[] = [];
  for (let offset = HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    const isToday = offset === 0;
    for (const schedule of schedules) {
      if (!activeIds.has(schedule.supplement_id)) continue;
      if (schedule.training_day_only && !trainingSet.has(date)) continue;
      if (isToday && schedule.time_slot !== 'morning') continue;
      const roll = random();
      if (roll < 0.06) continue;
      const skipped = roll < 0.09;
      const takenAt = parseDateKey(date);
      takenAt.setHours(schedule.time_slot === 'evening' ? 21 : schedule.time_slot === 'morning' ? 8 : 18, Math.floor(random() * 50));
      logs.push({
        id: crypto.randomUUID(),
        supplement_id: schedule.supplement_id,
        schedule_id: schedule.id,
        date,
        taken_at: skipped ? null : takenAt.toISOString(),
        skipped,
      });
    }
  }

  return { supplements, schedules, logs, training_days: trainingDays };
}
