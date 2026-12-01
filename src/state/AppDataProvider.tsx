import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  AppData,
  IntakeLog,
  IntakeSchedule,
  ScheduleDraft,
  Supplement,
  SupplementDraft,
} from '../types/supplement';
import { createEmptyData, type StorageAdapter } from '../services/storage';
import { roundAmount, statusOf, type IntakeStatus } from '../lib/intake';
import { AppDataContext, type AppDataContextValue } from './AppDataContext';

const STORAGE_ERROR = 'Änderungen konnten nicht gespeichert werden. Prüfe deine Verbindung oder den Browser-Speicher und lade die Seite neu.';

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

export function AppDataProvider({ adapter, children }: { adapter: StorageAdapter; children: ReactNode }) {
  const [data, setData] = useState<AppData>(createEmptyData);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const dataRef = useRef<AppData>(data);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const commit = useCallback((next: AppData) => {
    dataRef.current = next;
    setData(next);
  }, []);

  const persist = useCallback((operation: () => Promise<void>) => {
    const next = queueRef.current.then(operation).catch(() => {
      setStorageError(STORAGE_ERROR);
    });
    queueRef.current = next;
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    adapter
      .loadAll()
      .then((loaded) => {
        if (!cancelled) commit(loaded);
      })
      .catch(() => {
        if (!cancelled) setStorageError('Gespeicherte Daten konnten nicht geladen werden. Prüfe deine Verbindung und lade die Seite neu.');
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [adapter, commit]);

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
        await adapter.upsertSupplement(supplement);
        await adapter.upsertSchedules(schedules);
      });
      return supplement;
    },
    [adapter, commit, persist],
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
        await adapter.upsertSupplement(supplement);
        if (removedIds.length > 0) await adapter.deleteSchedules(removedIds);
        await adapter.upsertSchedules(schedules);
      });
    },
    [adapter, commit, persist],
  );

  const setSupplementActive = useCallback(
    async (id: string, active: boolean) => {
      const current = dataRef.current;
      const existing = current.supplements.find((s) => s.id === id);
      if (!existing || existing.is_active === active) return;
      const supplement = { ...existing, is_active: active };
      commit({ ...current, supplements: current.supplements.map((s) => (s.id === id ? supplement : s)) });
      await persist(() => adapter.upsertSupplement(supplement));
    },
    [adapter, commit, persist],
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
      await persist(() => adapter.deleteSupplement(id));
    },
    [adapter, commit, persist],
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
        await adapter.upsertLog(log);
        if (nextSupplement !== supplement) await adapter.upsertSupplement(nextSupplement);
      });
    },
    [adapter, commit, persist],
  );

  const setTrainingDay = useCallback(
    async (date: string, active: boolean) => {
      const current = dataRef.current;
      const days = new Set(current.training_days);
      if (active) days.add(date);
      else days.delete(date);
      commit({ ...current, training_days: [...days].sort() });
      await persist(() => adapter.setTrainingDay(date, active));
    },
    [adapter, commit, persist],
  );

  const exportBackup = useCallback(() => adapter.exportBackup(), [adapter]);

  const replaceAll = useCallback(
    async (next: AppData) => {
      commit(next);
      await persist(() => adapter.replaceAll(next));
    },
    [adapter, commit, persist],
  );

  const resetAll = useCallback(async () => {
    commit(createEmptyData());
    await persist(() => adapter.clear());
  }, [adapter, commit, persist]);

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
