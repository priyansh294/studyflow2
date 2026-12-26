import type {
  DailyCheckin,
  Habit,
  HabitLog,
  PeriodTask,
  Reflection,
  StudySession,
  TrackerData,
} from '../types/tracker';
import { addDays, getIsoWeekStart, getLocalToday, monthStartFromDate } from '../lib/dates';
import type { CreateHabitInput, TrackerRepository, UpdateHabitInput } from './repository';

const STORAGE_KEY = 'studyflow_v2_tracker_data_v1';
const DEMO_USER_ID = 'local-demo-user';

function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Deterministic pseudo-random helper so demo seed looks realistic and repeatable. */
function seeded(n: number): number {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/**
 * Generates an inviting first-run demo month so the dashboard immediately demonstrates
 * weekly tints, streaks, rings, daily chart, mood/sleep trends, plant growth, and study hours.
 */
export function buildDemoSeed(): TrackerData {
  const today = getLocalToday();
  const monthStart = monthStartFromDate(today);
  const prevMonthDate = addDays(monthStart, -1);
  const prevMonthStart = monthStartFromDate(prevMonthDate);
  const currentWeekStart = getIsoWeekStart(today);

  const habitDefs: Array<{ name: string; frequency: Habit['frequency']; goal_target: number | null; rate: number }> = [
    { name: 'Deep Study Block (90m)', frequency: 'daily', goal_target: null, rate: 0.9 },
    { name: 'Active Recall / Flashcards', frequency: 'daily', goal_target: null, rate: 0.8 },
    { name: 'Review Lecture Notes', frequency: 'daily', goal_target: null, rate: 0.72 },
    { name: 'Practice Problems', frequency: 'daily', goal_target: null, rate: 0.65 },
    { name: 'Evening Plan for Tomorrow', frequency: 'daily', goal_target: null, rate: 0.58 },
    { name: 'Weekly Mock Quiz', frequency: 'weekly', goal_target: 1, rate: 0.85 },
    { name: 'Weekly Progress Review', frequency: 'weekly', goal_target: 1, rate: 0.75 },
    { name: 'Monthly Syllabus Audit', frequency: 'monthly', goal_target: 1, rate: 1 },
  ];

  const habits: Habit[] = habitDefs.map((d, idx) => ({
    id: `demo-habit-${idx + 1}`,
    user_id: DEMO_USER_ID,
    name: d.name,
    frequency: d.frequency,
    goal_target: d.goal_target,
    sort_order: idx,
    created_at: prevMonthStart,
    archived_at: null,
  }));

  const logs: HabitLog[] = [];
  const checkins: DailyCheckin[] = [];
  const studySessions: StudySession[] = [];

  // Fill previous month + current month up to yesterday (leave some unticked today so user can experience ticking!)
  let cursor = prevMonthStart;
  let daySeed = 1;
  while (cursor <= today) {
    const isToday = cursor === today;
    const isCurrentMonth = cursor >= monthStart;

    habitDefs.forEach((def, hIdx) => {
      if (def.frequency === 'daily') {
        const shouldTick = isToday
          ? hIdx < 2 // 2 done today so Today list feels alive and actionable
          : (hIdx === 0 && cursor >= addDays(today, -6)) || seeded(daySeed * 17 + hIdx * 31) < def.rate;
        if (shouldTick) {
          logs.push({ habit_id: habits[hIdx].id, user_id: DEMO_USER_ID, log_date: cursor, completed: true });
        }
      } else if (def.frequency === 'weekly') {
        const dow = new Date(`${cursor}T12:00:00`).getDay();
        // Tick on Sundays (or Thursdays for variety)
        if ((hIdx === 5 && dow === 6 && !isToday) || (hIdx === 6 && dow === 0 && !isToday)) {
          if (seeded(daySeed * 23 + hIdx) < def.rate) {
            logs.push({ habit_id: habits[hIdx].id, user_id: DEMO_USER_ID, log_date: cursor, completed: true });
          }
        }
      } else if (def.frequency === 'monthly' && cursor === addDays(monthStart, 2) && cursor <= today) {
        logs.push({ habit_id: habits[hIdx].id, user_id: DEMO_USER_ID, log_date: cursor, completed: true });
      }
    });

    if (isCurrentMonth && !isToday) {
      const moodRoll = seeded(daySeed * 43);
      const mood = moodRoll > 0.72 ? 5 : moodRoll > 0.4 ? 4 : moodRoll > 0.18 ? 3 : moodRoll > 0.06 ? 2 : 1;
      const sleepRaw = 6.2 + seeded(daySeed * 59) * 2.5;
      const sleep_hours = Math.round(sleepRaw * 4) / 4;
      checkins.push({ user_id: DEMO_USER_ID, checkin_date: cursor, mood, sleep_hours });

      const studyRaw = 1.5 + seeded(daySeed * 71) * 4.5;
      studySessions.push({
        user_id: DEMO_USER_ID,
        study_date: cursor,
        hours: Math.round(studyRaw * 2) / 2,
        source: daySeed % 3 === 0 ? 'progress' : 'focus_mode',
      });
    } else if (isToday) {
      studySessions.push({ user_id: DEMO_USER_ID, study_date: cursor, hours: 1.5, source: 'focus_mode' });
    }

    cursor = addDays(cursor, 1);
    daySeed++;
  }

  const tasks: PeriodTask[] = [
    {
      id: 'demo-task-w1',
      user_id: DEMO_USER_ID,
      title: 'Finish Chapter 4 spaced-repetition deck',
      period_type: 'weekly',
      period_start: currentWeekStart,
      is_done: true,
      sort_order: 0,
      created_at: new Date().toISOString(),
    },
    {
      id: 'demo-task-w2',
      user_id: DEMO_USER_ID,
      title: 'Complete timed practice exam under 60 mins',
      period_type: 'weekly',
      period_start: currentWeekStart,
      is_done: false,
      sort_order: 1,
      created_at: new Date().toISOString(),
    },
    {
      id: 'demo-task-w3',
      user_id: DEMO_USER_ID,
      title: 'Summarize muddy points for office hours',
      period_type: 'weekly',
      period_start: currentWeekStart,
      is_done: false,
      sort_order: 2,
      created_at: new Date().toISOString(),
    },
    {
      id: 'demo-task-m1',
      user_id: DEMO_USER_ID,
      title: 'Consolidate all semester summary sheets',
      period_type: 'monthly',
      period_start: monthStart,
      is_done: true,
      sort_order: 0,
      created_at: new Date().toISOString(),
    },
    {
      id: 'demo-task-m2',
      user_id: DEMO_USER_ID,
      title: 'Archive completed coursework and plan next term',
      period_type: 'monthly',
      period_start: monthStart,
      is_done: false,
      sort_order: 1,
      created_at: new Date().toISOString(),
    },
  ];

  const reflections: Reflection[] = [
    {
      id: 'demo-ref-1',
      user_id: DEMO_USER_ID,
      month_start: monthStart,
      note: 'Morning deep study blocks right after breakfast gave me the highest focus. Next month, protect sleep above 7.5 hrs during exam week.',
      updated_at: new Date().toISOString(),
    },
  ];

  return { habits, logs, tasks, checkins, reflections, studySessions };
}

function readStorage(): TrackerData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildDemoSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<TrackerData>;
    return {
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      checkins: Array.isArray(parsed.checkins) ? parsed.checkins : [],
      reflections: Array.isArray(parsed.reflections) ? parsed.reflections : [],
      studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
    };
  } catch {
    return buildDemoSeed();
  }
}

function writeStorage(data: TrackerData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Surface storage quota failure so optimistic UI can roll back
    throw new Error('Could not save to browser storage (storage may be full or restricted).');
  }
}

export function createLocalRepository(): TrackerRepository {
  return {
    mode: 'local',

    async loadAll() {
      return readStorage();
    },

    async createHabit(input: CreateHabitInput, sortOrder: number): Promise<Habit> {
      const data = readStorage();
      const habit: Habit = {
        id: uid(),
        user_id: DEMO_USER_ID,
        name: input.name.trim(),
        frequency: input.frequency,
        goal_target: input.goal_target,
        sort_order: sortOrder,
        created_at: getLocalToday(),
        archived_at: null,
      };
      data.habits.push(habit);
      writeStorage(data);
      return habit;
    },

    async createHabitsBulk(inputs: CreateHabitInput[], startSortOrder: number): Promise<Habit[]> {
      const data = readStorage();
      const today = getLocalToday();
      const created: Habit[] = inputs.map((input, idx) => ({
        id: uid(),
        user_id: DEMO_USER_ID,
        name: input.name.trim(),
        frequency: input.frequency,
        goal_target: input.goal_target,
        sort_order: startSortOrder + idx,
        created_at: today,
        archived_at: null,
      }));
      data.habits.push(...created);
      writeStorage(data);
      return created;
    },

    async updateHabit(input: UpdateHabitInput): Promise<Habit> {
      const data = readStorage();
      const idx = data.habits.findIndex((h) => h.id === input.id);
      if (idx === -1) throw new Error('Habit not found.');
      const updated: Habit = {
        ...data.habits[idx],
        name: input.name.trim(),
        frequency: input.frequency,
        goal_target: input.goal_target,
      };
      data.habits[idx] = updated;
      writeStorage(data);
      return updated;
    },

    async reorderHabits(orderedIds: string[]): Promise<void> {
      const data = readStorage();
      const orderMap = new Map(orderedIds.map((id, i) => [id, i]));
      data.habits = data.habits.map((h) =>
        orderMap.has(h.id) ? { ...h, sort_order: orderMap.get(h.id)! } : h,
      );
      writeStorage(data);
    },

    async setHabitArchived(id: string, archivedAt: string | null): Promise<Habit> {
      const data = readStorage();
      const idx = data.habits.findIndex((h) => h.id === id);
      if (idx === -1) throw new Error('Habit not found.');
      const updated: Habit = { ...data.habits[idx], archived_at: archivedAt };
      data.habits[idx] = updated;
      writeStorage(data);
      return updated;
    },

    async deleteHabit(id: string): Promise<void> {
      const data = readStorage();
      data.habits = data.habits.filter((h) => h.id !== id);
      data.logs = data.logs.filter((l) => l.habit_id !== id);
      writeStorage(data);
    },

    async setHabitLog(habitId: string, logDate: string, completed: boolean): Promise<void> {
      if (logDate > getLocalToday()) {
        throw new Error('Future dates cannot be ticked.');
      }
      const data = readStorage();
      const idx = data.logs.findIndex((l) => l.habit_id === habitId && l.log_date === logDate);
      if (idx >= 0) {
        data.logs[idx] = { ...data.logs[idx], completed };
      } else {
        data.logs.push({ habit_id: habitId, user_id: DEMO_USER_ID, log_date: logDate, completed });
      }
      writeStorage(data);
    },

    async createTask(input, sortOrder: number): Promise<PeriodTask> {
      const data = readStorage();
      const task: PeriodTask = {
        id: uid(),
        user_id: DEMO_USER_ID,
        title: input.title.trim(),
        period_type: input.period_type,
        period_start: input.period_start,
        is_done: false,
        sort_order: sortOrder,
        created_at: new Date().toISOString(),
      };
      data.tasks.push(task);
      writeStorage(data);
      return task;
    },

    async toggleTask(id: string, isDone: boolean): Promise<PeriodTask> {
      const data = readStorage();
      const idx = data.tasks.findIndex((t) => t.id === id);
      if (idx === -1) throw new Error('Task not found.');
      const updated: PeriodTask = { ...data.tasks[idx], is_done: isDone };
      data.tasks[idx] = updated;
      writeStorage(data);
      return updated;
    },

    async deleteTask(id: string): Promise<void> {
      const data = readStorage();
      data.tasks = data.tasks.filter((t) => t.id !== id);
      writeStorage(data);
    },

    async upsertCheckin(checkinDate: string, mood: number | null, sleepHours: number | null): Promise<DailyCheckin> {
      const data = readStorage();
      const record: DailyCheckin = {
        user_id: DEMO_USER_ID,
        checkin_date: checkinDate,
        mood,
        sleep_hours: sleepHours,
      };
      const idx = data.checkins.findIndex((c) => c.checkin_date === checkinDate);
      if (idx >= 0) {
        data.checkins[idx] = record;
      } else {
        data.checkins.push(record);
      }
      writeStorage(data);
      return record;
    },

    async deleteCheckin(checkinDate: string): Promise<void> {
      const data = readStorage();
      data.checkins = data.checkins.filter((c) => c.checkin_date !== checkinDate);
      writeStorage(data);
    },

    async upsertReflection(monthStart: string, note: string): Promise<Reflection> {
      const data = readStorage();
      const now = new Date().toISOString();
      const idx = data.reflections.findIndex((r) => r.month_start === monthStart);
      if (idx >= 0) {
        const updated: Reflection = { ...data.reflections[idx], note, updated_at: now };
        data.reflections[idx] = updated;
        writeStorage(data);
        return updated;
      }
      const created: Reflection = {
        id: uid(),
        user_id: DEMO_USER_ID,
        month_start: monthStart,
        note,
        updated_at: now,
      };
      data.reflections.push(created);
      writeStorage(data);
      return created;
    },

    async upsertStudyHours(studyDate: string, hours: number, source: StudySession['source'] = 'manual'): Promise<StudySession> {
      const data = readStorage();
      const record: StudySession = {
        user_id: DEMO_USER_ID,
        study_date: studyDate,
        hours: Math.max(0, Math.min(24, Number(hours.toFixed(2)))),
        source,
      };
      const idx = data.studySessions.findIndex((s) => s.study_date === studyDate);
      if (idx >= 0) {
        data.studySessions[idx] = record;
      } else {
        data.studySessions.push(record);
      }
      writeStorage(data);
      return record;
    },

    async resetDemoData() {
      writeStorage(buildDemoSeed());
    },

    async clearAllDemoData() {
      writeStorage({ habits: [], logs: [], tasks: [], checkins: [], reflections: [], studySessions: [] });
    },
  };
}
