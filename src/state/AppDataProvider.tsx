import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  AppData,
  IntakeLog,
  IntakeSchedule,
  ScheduleDraft,
  Supplement,
  SupplementDraft,
} from '../types/supplement';
import { createEmptyData, storage } from '../services/storage';
import { roundAmount, statusOf, type IntakeStatus } from '../lib/intake';
import { AppDataContext, type AppDataContextValue } from './AppDataContext';

const STORAGE_ERROR = 'Änderungen konnten nicht gespeichert werden. Prüfe, ob der Browser-Speicher voll oder blockiert ist.';

function buildSchedules(supplementId: string, drafts: ScheduleDraft[], existing: IntakeSchedule[]): IntakeSchedule[] {
  return drafts.map((draft) => {
    const match = existing.find((s) => s.time_slot === draft.time_slot);
    return {
      id: match ? match.id : crypto.randomUUID(),
      supplement_id: supplementId,
      time_slot: draft.time_slot,
      dose_multiplier: draft.dose_multiplier,
      training_day_only: draft.training_day_only,
    };
  });
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(createEmptyData);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const dataRef = useRef<AppData>(data);

  const commit = useCallback((next: AppData) => {
    dataRef.current = next;
    setData(next);
  }, []);

  const persist = useCallback(async (operation: () => Promise<void>) => {
    try {
      await operation();
    } catch {
      setStorageError(STORAGE_ERROR);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    storage
      .loadAll()
      .then((loaded) => {
        if (!cancelled) commit(loaded);
      })
      .catch(() => {
        if (!cancelled) setStorageError('Gespeicherte Daten konnten nicht geladen werden.');
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [commit]);

  const createSupplement = useCallback(
    async (draft: SupplementDraft, scheduleDrafts: ScheduleDraft[]) => {
      const supplement: Supplement = { ...draft, id: crypto.randomUUID(), created_at: new Date().toISOString() };
      const schedules = buildSchedules(supplement.id, scheduleDrafts, []);
      const current = dataRef.current;
      commit({
        ...current,
        supplements: [...current.supplements, supplement],
        schedules: [...current.schedules, ...schedules],
      });
      await persist(async () => {
        await storage.upsertSupplement(supplement);
        await storage.upsertSchedules(schedules);
      });
      return supplement;
    },
    [commit, persist],
  );

  const updateSupplement = useCallback(
    async (id: string, draft: SupplementDraft, scheduleDrafts: ScheduleDraft[]) => {
      const current = dataRef.current;
      const existing = current.supplements.find((s) => s.id === id);
      if (!existing) return;
      const supplement: Supplement = { ...draft, id, created_at: existing.created_at };
      const previousSchedules = current.schedules.filter((s) => s.supplement_id === id);
      const schedules = buildSchedules(id, scheduleDrafts, previousSchedules);
      const keptIds = new Set(schedules.map((s) => s.id));
      const removedIds = previousSchedules.filter((s) => !keptIds.has(s.id)).map((s) => s.id);
      const removedSet = new Set(removedIds);
      commit({
        ...current,
        supplements: current.supplements.map((s) => (s.id === id ? supplement : s)),
        schedules: [...current.schedules.filter((s) => s.supplement_id !== id), ...schedules],
        logs: current.logs.filter((l) => !removedSet.has(l.schedule_id)),
      });
      await persist(async () => {
        await storage.upsertSupplement(supplement);
        if (removedIds.length > 0) await storage.deleteSchedules(removedIds);
        await storage.upsertSchedules(schedules);
      });
    },
    [commit, persist],
  );

  const setSupplementActive = useCallback(
    async (id: string, active: boolean) => {
      const current = dataRef.current;
      const existing = current.supplements.find((s) => s.id === id);
      if (!existing || existing.is_active === active) return;
      const supplement = { ...existing, is_active: active };
      commit({ ...current, supplements: current.supplements.map((s) => (s.id === id ? supplement : s)) });
      await persist(() => storage.upsertSupplement(supplement));
    },
    [commit, persist],
  );

  const deleteSupplement = useCallback(
    async (id: string) => {
      const current = dataRef.current;
      commit({
        ...current,
        supplements: current.supplements.filter((s) => s.id !== id),
        schedules: current.schedules.filter((s) => s.supplement_id !== id),
        logs: current.logs.filter((l) => l.supplement_id !== id),
      });
      await persist(() => storage.deleteSupplement(id));
    },
    [commit, persist],
  );

  const setIntakeStatus = useCallback(
    async (scheduleId: string, date: string, status: IntakeStatus) => {
      const current = dataRef.current;
      const schedule = current.schedules.find((s) => s.id === scheduleId);
      if (!schedule) return;
      const supplement = current.supplements.find((s) => s.id === schedule.supplement_id);
      if (!supplement) return;
      const existingLog = current.logs.find((l) => l.schedule_id === scheduleId && l.date === date);
      const previous = statusOf(existingLog);
      if (previous === status) return;

      const dose = supplement.dosage_amount * schedule.dose_multiplier;
      const stockDelta = (previous === 'taken' ? dose : 0) - (status === 'taken' ? dose : 0);
      const nextSupplement: Supplement =
        supplement.stock_remaining !== null && stockDelta !== 0
          ? { ...supplement, stock_remaining: roundAmount(Math.max(0, supplement.stock_remaining + stockDelta)) }
          : supplement;

      const log: IntakeLog = {
        id: existingLog ? existingLog.id : crypto.randomUUID(),
        supplement_id: supplement.id,
        schedule_id: scheduleId,
        date,
        taken_at: status === 'taken' ? new Date().toISOString() : null,
        skipped: status === 'skipped',
      };

      commit({
        ...current,
        supplements:
          nextSupplement === supplement
            ? current.supplements
            : current.supplements.map((s) => (s.id === supplement.id ? nextSupplement : s)),
        logs: existingLog ? current.logs.map((l) => (l.id === log.id ? log : l)) : [...current.logs, log],
      });
      await persist(async () => {
        await storage.upsertLog(log);
        if (nextSupplement !== supplement) await storage.upsertSupplement(nextSupplement);
      });
    },
    [commit, persist],
  );

  const setTrainingDay = useCallback(
    async (date: string, active: boolean) => {
      const current = dataRef.current;
      const days = new Set(current.training_days);
      if (active) days.add(date);
      else days.delete(date);
      commit({ ...current, training_days: [...days].sort() });
      await persist(() => storage.setTrainingDay(date, active));
    },
    [commit, persist],
  );

  const exportBackup = useCallback(() => storage.exportBackup(), []);

  const replaceAll = useCallback(
    async (next: AppData) => {
      commit(next);
      await persist(() => storage.replaceAll(next));
    },
    [commit, persist],
  );

  const resetAll = useCallback(async () => {
    commit(createEmptyData());
    await persist(() => storage.clear());
  }, [commit, persist]);

  const dismissStorageError = useCallback(() => setStorageError(null), []);

  const value = useMemo<AppDataContextValue>(
    () => ({
      data,
      ready,
      storageError,
      createSupplement,
      updateSupplement,
      setSupplementActive,
      deleteSupplement,
      setIntakeStatus,
      setTrainingDay,
      exportBackup,
      replaceAll,
      resetAll,
      dismissStorageError,
    }),
    [
      data,
      ready,
      storageError,
      createSupplement,
      updateSupplement,
      setSupplementActive,
      deleteSupplement,
      setIntakeStatus,
      setTrainingDay,
      exportBackup,
      replaceAll,
      resetAll,
      dismissStorageError,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
