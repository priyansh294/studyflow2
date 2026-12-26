import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DailyCheckin,
  Habit,
  HabitLog,
  PeriodTask,
  Reflection,
  StudySession,
  TrackerData,
} from '../types/tracker';
import type { CreateHabitInput, TrackerRepository, UpdateHabitInput } from '../data/repository';
import { subscribeFocusSessionUpdates } from '../data/focusHoursAdapter';
import { getLocalToday, getMonthEnd, getMonthStart } from '../lib/dates';
import { STUDY_HABIT_TEMPLATE } from '../lib/templates';

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  message: string;
}

const EMPTY_DATA: TrackerData = {
  habits: [],
  logs: [],
  tasks: [],
  checkins: [],
  reflections: [],
  studySessions: [],
};

export function useTracker(
  repository: TrackerRepository,
  year: number,
  monthIndex: number,
  today: string = getLocalToday(),
) {
  const [data, setData] = useState<TrackerData>(EMPTY_DATA);
  const [serverStreaks, setServerStreaks] = useState<Record<string, number> | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(0);
  const requestIdRef = useRef(0);
  const streakRequestIdRef = useRef(0);
  const dataRef = useRef<TrackerData>(data);
  dataRef.current = data;

  const monthStart = useMemo(() => getMonthStart(year, monthIndex), [year, monthIndex]);
  const monthEnd = useMemo(() => getMonthEnd(year, monthIndex), [year, monthIndex]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((kind: ToastMessage['kind'], message: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev.slice(-2), { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, kind === 'error' ? 5000 : 3000);
  }, []);

  const refreshStreaks = useCallback(
    async (asOf: string) => {
      if (!repository.loadStreaks) {
        setServerStreaks(undefined);
        return;
      }
      const streakReqId = ++streakRequestIdRef.current;
      try {
        const freshStreaks = await repository.loadStreaks(asOf);
        if (streakReqId !== streakRequestIdRef.current) return; // Ignore stale response
        setServerStreaks(freshStreaks);
      } catch {
        // Never fail/revert data on streak RPC error; fall back to local calculation
        if (streakReqId !== streakRequestIdRef.current) return;
        setServerStreaks(undefined);
      }
    },
    [repository],
  );

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const streakReqId = ++streakRequestIdRef.current;
    setLoading(true);
    setLoadError(null);
    try {
      const streaksPromise = repository.loadStreaks
        ? repository.loadStreaks(today).catch(() => undefined)
        : Promise.resolve(undefined);

      const [loaded, streaks] = await Promise.all([
        repository.loadAll(monthStart, monthEnd),
        streaksPromise,
      ]);

      if (requestId !== requestIdRef.current) return; // Ignore stale response
      setData(loaded);
      if (streakReqId === streakRequestIdRef.current) {
        setServerStreaks(streaks);
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return; // Ignore stale error
      const msg = err instanceof Error ? err.message : 'Unable to load tracker data.';
      setLoadError(msg);
      pushToast('error', msg);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [repository, monthStart, monthEnd, today, pushToast]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Reload streaks whenever "today" rolls over at midnight (without needing full reload if same month)
  const prevTodayRef = useRef(today);
  useEffect(() => {
    if (prevTodayRef.current !== today) {
      prevTodayRef.current = today;
      void refreshStreaks(today);
    }
  }, [today, refreshStreaks]);

  // Listen to Focus Mode / Progress hours updates (FR-15)
  useEffect(() => {
    return subscribeFocusSessionUpdates((detail) => {
      void (async () => {
        try {
          const saved = await repository.upsertStudyHours(detail.study_date, detail.hours, detail.source);
          setData((prev) => {
            const others = prev.studySessions.filter((s) => s.study_date !== saved.study_date);
            return { ...prev, studySessions: [...others, saved] };
          });
        } catch (err) {
          pushToast('error', err instanceof Error ? err.message : 'Failed to sync study hours.');
        }
      })();
    });
  }, [repository, pushToast]);

  /** FR-03 & NFR: Optimistic tick (<100ms) with revert only if saving the tick itself fails. */
  const toggleHabitLog = useCallback(
    async (habitId: string, logDate: string) => {
      if (logDate > today) {
        pushToast('info', 'Future dates cannot be ticked.');
        return;
      }

      const prevLogs = dataRef.current.logs;
      const existing = prevLogs.find((l) => l.habit_id === habitId && l.log_date === logDate);
      const nextCompleted = !(existing?.completed ?? false);
      const userId = dataRef.current.habits.find((h) => h.id === habitId)?.user_id ?? 'local-demo-user';

      const optimisticLogs: HabitLog[] = existing
        ? prevLogs.map((l) =>
            l.habit_id === habitId && l.log_date === logDate ? { ...l, completed: nextCompleted } : l,
          )
        : [...prevLogs, { habit_id: habitId, user_id: userId, log_date: logDate, completed: nextCompleted }];

      setData((prev) => ({ ...prev, logs: optimisticLogs }));

      // 1. Save the tick itself — revert only if this fails
      try {
        await repository.setHabitLog(habitId, logDate, nextCompleted);
      } catch (err) {
        setData((prev) => ({ ...prev, logs: prevLogs }));
        const msg = err instanceof Error ? err.message : 'Failed to save tick. Reverted.';
        pushToast('error', `${msg} Changes reverted.`);
        return;
      }

      // 2. Refresh streaks in its own try/catch so failure never reverts the saved tick
      if (repository.loadStreaks) {
        const streakReqId = ++streakRequestIdRef.current;
        try {
          const freshStreaks = await repository.loadStreaks(today);
          if (streakReqId !== streakRequestIdRef.current) return; // Ignore older response
          setServerStreaks(freshStreaks);
        } catch {
          // Keep the saved tick; fall back to local streaks if this was the latest request
          if (streakReqId === streakRequestIdRef.current) {
            setServerStreaks(undefined);
          }
        }
      }
    },
    [repository, today, pushToast],
  );

  const createHabit = useCallback(
    async (input: CreateHabitInput) => {
      const maxSort = dataRef.current.habits.reduce((m, h) => Math.max(m, h.sort_order), -1);
      const created = await repository.createHabit(input, maxSort + 1);
      setData((prev) => ({ ...prev, habits: [...prev.habits, created] }));
      pushToast('success', `Added "${created.name}".`);
    },
    [repository, pushToast],
  );

  const applyStudyTemplate = useCallback(async () => {
    const maxSort = dataRef.current.habits.reduce((m, h) => Math.max(m, h.sort_order), -1);
    const created = await repository.createHabitsBulk([...STUDY_HABIT_TEMPLATE], maxSort + 1);
    setData((prev) => ({ ...prev, habits: [...prev.habits, ...created] }));
    pushToast('success', `Added ${created.length} habits from the Study Template.`);
  }, [repository, pushToast]);

  const updateHabit = useCallback(
    async (input: UpdateHabitInput) => {
      const updated = await repository.updateHabit(input);
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === updated.id ? updated : h)),
      }));
      pushToast('success', `Updated "${updated.name}".`);
    },
    [repository, pushToast],
  );

  const reorderHabits = useCallback(
    async (orderedIds: string[]) => {
      const prevHabits = dataRef.current.habits;
      const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
      setData((prev) => ({
        ...prev,
        habits: prev.habits
          .map((h) => (orderMap.has(h.id) ? { ...h, sort_order: orderMap.get(h.id)! } : h))
          .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)),
      }));
      try {
        await repository.reorderHabits(orderedIds);
      } catch (err) {
        setData((prev) => ({ ...prev, habits: prevHabits }));
        pushToast('error', err instanceof Error ? err.message : 'Could not reorder habits.');
      }
    },
    [repository, pushToast],
  );

  const setHabitArchived = useCallback(
    async (habit: Habit, archive: boolean) => {
      const archivedAt = archive ? today : null;
      const updated = await repository.setHabitArchived(habit.id, archivedAt);
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === updated.id ? updated : h)),
      }));
      pushToast(
        'info',
        archive
          ? `Archived "${habit.name}". It remains visible in past months.`
          : `Restored "${habit.name}".`,
      );
    },
    [repository, today, pushToast],
  );

  const deleteHabit = useCallback(
    async (habit: Habit) => {
      await repository.deleteHabit(habit.id);
      setData((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habit.id),
        logs: prev.logs.filter((l) => l.habit_id !== habit.id),
      }));
      pushToast('info', `Deleted "${habit.name}".`);
    },
    [repository, pushToast],
  );

  const createTask = useCallback(
    async (title: string, periodType: 'weekly' | 'monthly', periodStart: string) => {
      const maxSort = dataRef.current.tasks.reduce((m, t) => Math.max(m, t.sort_order), -1);
      const created = await repository.createTask(
        { title, period_type: periodType, period_start: periodStart },
        maxSort + 1,
      );
      setData((prev) => ({ ...prev, tasks: [...prev.tasks, created] }));
    },
    [repository],
  );

  const toggleTask = useCallback(
    async (task: PeriodTask) => {
      const prevTasks = dataRef.current.tasks;
      const nextDone = !task.is_done;
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, is_done: nextDone } : t)),
      }));
      try {
        await repository.toggleTask(task.id, nextDone);
      } catch (err) {
        setData((prev) => ({ ...prev, tasks: prevTasks }));
        pushToast('error', err instanceof Error ? err.message : 'Failed to update task.');
      }
    },
    [repository, pushToast],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      const prevTasks = dataRef.current.tasks;
      setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
      try {
        await repository.deleteTask(taskId);
      } catch (err) {
        setData((prev) => ({ ...prev, tasks: prevTasks }));
        pushToast('error', err instanceof Error ? err.message : 'Failed to delete task.');
      }
    },
    [repository, pushToast],
  );

  const saveCheckin = useCallback(
    async (checkinDate: string, mood: number | null, sleepHours: number | null) => {
      const saved: DailyCheckin = await repository.upsertCheckin(checkinDate, mood, sleepHours);
      setData((prev) => {
        const others = prev.checkins.filter((c) => c.checkin_date !== checkinDate);
        return { ...prev, checkins: [...others, saved].sort((a, b) => a.checkin_date.localeCompare(b.checkin_date)) };
      });
      pushToast('success', 'Private check-in saved.');
    },
    [repository, pushToast],
  );

  const deleteCheckin = useCallback(
    async (checkinDate: string) => {
      await repository.deleteCheckin(checkinDate);
      setData((prev) => ({
        ...prev,
        checkins: prev.checkins.filter((c) => c.checkin_date !== checkinDate),
      }));
      pushToast('info', 'Private check-in deleted.');
    },
    [repository, pushToast],
  );

  const saveReflection = useCallback(
    async (note: string): Promise<Reflection> => {
      const saved = await repository.upsertReflection(monthStart, note);
      setData((prev) => {
        const others = prev.reflections.filter((r) => r.month_start !== monthStart);
        return { ...prev, reflections: [...others, saved] };
      });
      return saved;
    },
    [repository, monthStart],
  );

  const saveStudyHours = useCallback(
    async (studyDate: string, hours: number, source: StudySession['source'] = 'manual') => {
      const saved = await repository.upsertStudyHours(studyDate, hours, source);
      setData((prev) => {
        const others = prev.studySessions.filter((s) => s.study_date !== studyDate);
        return { ...prev, studySessions: [...others, saved].sort((a, b) => a.study_date.localeCompare(b.study_date)) };
      });
      pushToast('success', `Saved ${saved.hours}h study time.`);
    },
    [repository, pushToast],
  );

  const resetDemoData = useCallback(async () => {
    if (!repository.resetDemoData) return;
    await repository.resetDemoData();
    await refresh();
    pushToast('info', 'Sample study data restored.');
  }, [repository, refresh, pushToast]);

  const clearAllDemoData = useCallback(async () => {
    if (!repository.clearAllDemoData) return;
    await repository.clearAllDemoData();
    await refresh();
    pushToast('info', 'Cleared local data. Try starting from the Study Template!');
  }, [repository, refresh, pushToast]);

  return {
    data,
    serverStreaks,
    loading,
    loadError,
    toasts,
    dismissToast,
    pushToast,
    refresh,
    toggleHabitLog,
    createHabit,
    applyStudyTemplate,
    updateHabit,
    reorderHabits,
    setHabitArchived,
    deleteHabit,
    createTask,
    toggleTask,
    deleteTask,
    saveCheckin,
    deleteCheckin,
    saveReflection,
    saveStudyHours,
    resetDemoData,
    clearAllDemoData,
  };
}