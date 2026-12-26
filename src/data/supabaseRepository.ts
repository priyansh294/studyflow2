import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  DailyCheckin,
  Habit,
  PeriodTask,
  Reflection,
  StudySession,
  TrackerData,
} from '../types/tracker';
import { addDays, getLocalToday } from '../lib/dates';
import type { CreateHabitInput, TrackerRepository, UpdateHabitInput } from './repository';

const PAGE_SIZE = 1000;

async function fetchAllHabitLogs(
  client: SupabaseClient,
  logsStart: string,
  rangeEnd: string,
): Promise<TrackerData['logs']> {
  const all: TrackerData['logs'] = [];
  let from = 0;

  while (true) {
    const { data, error } = await client
      .from('habit_logs')
      .select('habit_id, user_id, log_date, completed')
      .gte('log_date', logsStart)
      .lte('log_date', rangeEnd)
      .order('log_date', { ascending: true })
      .order('habit_id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;

    all.push(...(data as TrackerData['logs']));
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

/**
 * Supabase Postgres repository enforcing Row Level Security (RLS).
 * Every table restricts SELECT/INSERT/UPDATE/DELETE to `auth.uid() = user_id`.
 */
export function createSupabaseRepository(client: SupabaseClient, userId: string): TrackerRepository {
  return {
    mode: 'supabase',

    async loadAll(monthStart: string, rangeEnd: string): Promise<TrackerData> {
      // Load 90 days of trailing logs so streaks crossing month boundaries stay exact
      const logsStart = addDays(monthStart, -90);
      const tasksStart = addDays(monthStart, -7);

      const [habitsRes, logs, tasksRes, checkinsRes, reflectionsRes, studyRes] = await Promise.all([
        client
          .from('habits')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        fetchAllHabitLogs(client, logsStart, rangeEnd),
        client
          .from('period_tasks')
          .select('*')
          .gte('period_start', tasksStart)
          .lte('period_start', rangeEnd)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        client
          .from('daily_checkins')
          .select('user_id, checkin_date, mood, sleep_hours')
          .gte('checkin_date', monthStart)
          .lte('checkin_date', rangeEnd),
        client
          .from('reflections')
          .select('*')
          .eq('month_start', monthStart),
        client
          .from('study_sessions')
          .select('user_id, study_date, hours, source')
          .gte('study_date', monthStart)
          .lte('study_date', rangeEnd),
      ]);

      const firstError =
        habitsRes.error ||
        tasksRes.error ||
        checkinsRes.error ||
        reflectionsRes.error ||
        studyRes.error;

      if (firstError) throw new Error(firstError.message);

      return {
        habits: (habitsRes.data ?? []) as Habit[],
        logs,
        tasks: (tasksRes.data ?? []) as PeriodTask[],
        checkins: ((checkinsRes.data ?? []) as Array<{ user_id: string; checkin_date: string; mood: number | null; sleep_hours: number | string | null }>).map((c) => ({
          ...c,
          sleep_hours: c.sleep_hours === null ? null : Number(c.sleep_hours),
        })),
        reflections: (reflectionsRes.data ?? []) as Reflection[],
        studySessions: ((studyRes.data ?? []) as Array<{ user_id: string; study_date: string; hours: number | string; source: StudySession['source'] }>).map((s) => ({
          ...s,
          hours: Number(s.hours),
        })),
      };
    },

    async loadStreaks(asOf: string): Promise<Record<string, number>> {
      const { data, error } = await client.rpc('get_habit_streaks', { p_as_of: asOf });
      if (error) throw new Error(error.message);

      const map: Record<string, number> = {};
      for (const row of (data ?? []) as Array<{ habit_id: string; current_streak: number }>) {
        map[row.habit_id] = row.current_streak;
      }
      return map;
    },

    async createHabit(input: CreateHabitInput, sortOrder: number): Promise<Habit> {
      const { data, error } = await client
        .from('habits')
        .insert({
          user_id: userId,
          name: input.name.trim(),
          frequency: input.frequency,
          goal_target: input.goal_target,
          sort_order: sortOrder,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as Habit;
    },

    async createHabitsBulk(inputs: CreateHabitInput[], startSortOrder: number): Promise<Habit[]> {
      const rows = inputs.map((input, idx) => ({
        user_id: userId,
        name: input.name.trim(),
        frequency: input.frequency,
        goal_target: input.goal_target,
        sort_order: startSortOrder + idx,
      }));
      const { data, error } = await client.from('habits').insert(rows).select('*');
      if (error) throw new Error(error.message);
      return (data ?? []) as Habit[];
    },

    async updateHabit(input: UpdateHabitInput): Promise<Habit> {
      const { data, error } = await client
        .from('habits')
        .update({
          name: input.name.trim(),
          frequency: input.frequency,
          goal_target: input.goal_target,
        })
        .eq('id', input.id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as Habit;
    },

    async reorderHabits(orderedIds: string[]): Promise<void> {
      const results = await Promise.all(
        orderedIds.map((id, idx) =>
          client.from('habits').update({ sort_order: idx }).eq('id', id),
        ),
      );
      const firstError = results.find((r) => r.error)?.error;
      if (firstError) throw new Error(`Failed to save habit order: ${firstError.message}`);
    },

    async setHabitArchived(id: string, archivedAt: string | null): Promise<Habit> {
      const { data, error } = await client
        .from('habits')
        .update({ archived_at: archivedAt })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as Habit;
    },

    async deleteHabit(id: string): Promise<void> {
      const { error } = await client.from('habits').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },

    async setHabitLog(habitId: string, logDate: string, completed: boolean): Promise<void> {
      if (logDate > getLocalToday()) {
        throw new Error('Future dates cannot be ticked.');
      }
      const { error } = await client
        .from('habit_logs')
        .upsert(
          { habit_id: habitId, user_id: userId, log_date: logDate, completed },
          { onConflict: 'habit_id,log_date' },
        );
      if (error) throw new Error(error.message);
    },

    async createTask(input, sortOrder: number): Promise<PeriodTask> {
      const { data, error } = await client
        .from('period_tasks')
        .insert({
          user_id: userId,
          title: input.title.trim(),
          period_type: input.period_type,
          period_start: input.period_start,
          is_done: false,
          sort_order: sortOrder,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as PeriodTask;
    },

    async toggleTask(id: string, isDone: boolean): Promise<PeriodTask> {
      const { data, error } = await client
        .from('period_tasks')
        .update({ is_done: isDone })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as PeriodTask;
    },

    async deleteTask(id: string): Promise<void> {
      const { error } = await client.from('period_tasks').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },

    async upsertCheckin(checkinDate: string, mood: number | null, sleepHours: number | null): Promise<DailyCheckin> {
      const { data, error } = await client
        .from('daily_checkins')
        .upsert(
          { user_id: userId, checkin_date: checkinDate, mood, sleep_hours: sleepHours },
          { onConflict: 'user_id,checkin_date' },
        )
        .select('user_id, checkin_date, mood, sleep_hours')
        .single();
      if (error) throw new Error(error.message);
      return {
        user_id: data.user_id,
        checkin_date: data.checkin_date,
        mood: data.mood,
        sleep_hours: data.sleep_hours === null ? null : Number(data.sleep_hours),
      };
    },

    async deleteCheckin(checkinDate: string): Promise<void> {
      const { error } = await client
        .from('daily_checkins')
        .delete()
        .eq('checkin_date', checkinDate);
      if (error) throw new Error(error.message);
    },

    async upsertReflection(monthStart: string, note: string): Promise<Reflection> {
      const { data, error } = await client
        .from('reflections')
        .upsert(
          { user_id: userId, month_start: monthStart, note },
          { onConflict: 'user_id,month_start' },
        )
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as Reflection;
    },

    async upsertStudyHours(studyDate: string, hours: number, source: StudySession['source'] = 'manual'): Promise<StudySession> {
      const safeHours = Math.max(0, Math.min(24, Number(hours.toFixed(2))));
      const { data, error } = await client
        .from('study_sessions')
        .upsert(
          { user_id: userId, study_date: studyDate, hours: safeHours, source },
          { onConflict: 'user_id,study_date' },
        )
        .select('user_id, study_date, hours, source')
        .single();
      if (error) throw new Error(error.message);
      return {
        user_id: data.user_id,
        study_date: data.study_date,
        hours: Number(data.hours),
        source: data.source,
      };
    },
  };
}