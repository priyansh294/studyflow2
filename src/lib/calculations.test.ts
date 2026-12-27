import { describe, expect, it } from 'vitest';
import {
  buildCompletedSet,
  calcDailyCompletion,
  calcHabitMonthStats,
  calcHabitStreak,
  calcMonthlyCompletion,
  calcWeeklyCompletion,
  computeMonthDashboard,
  getPlantStage,
  getTopHabits,
} from './calculations';
import { buildMonthCalendar, getIsoWeekStart } from './dates';
import type { Habit, HabitLog } from '../types/tracker';

function makeHabit(overrides: Partial<Habit> & { id: string; name: string }): Habit {
  return {
    user_id: 'u1',
    frequency: 'daily',
    goal_target: null,
    sort_order: 0,
    created_at: '2026-12-01',
    archived_at: null,
    ...overrides,
  };
}

function makeLogs(habitId: string, dates: string[]): HabitLog[] {
  return dates.map((log_date) => ({
    habit_id: habitId,
    user_id: 'u1',
    log_date,
    completed: true,
  }));
}

describe('StudyFlow 2.0 Section 4 calculation rules', () => {
  const today = '2026-12-05';
  const { days, weeks } = buildMonthCalendar(2026, 11, today); // December 2026

  it('groups December 2026 dates by ISO Monday-start weeks', () => {
    // Dec 1, 2026 is Tuesday -> ISO week starts Monday Nov 30, 2026
    expect(getIsoWeekStart('2026-12-01')).toBe('2026-11-30');
    expect(weeks[0].days.map((d) => d.dayOfMonth)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(weeks[1].days.map((d) => d.dayOfMonth)).toEqual([7, 8, 9, 10, 11, 12, 13]);
    expect(days).toHaveLength(31);
  });

  it('calculates daily completion as ticked ÷ active daily habits, returning null when none active', () => {
    const h1 = makeHabit({ id: 'h1', name: 'Read', created_at: '2026-12-01' });
    const h2 = makeHabit({ id: 'h2', name: 'Practice', created_at: '2026-12-03' });
    const h3 = makeHabit({ id: 'h3', name: 'Weekly Quiz', frequency: 'weekly', created_at: '2026-12-01' });
    const completed = buildCompletedSet([
      ...makeLogs('h1', ['2026-12-01', '2026-12-03']),
      ...makeLogs('h3', ['2026-12-01']),
    ]);

    // Dec 1: only h1 is active daily -> 1/1 = 100% (weekly habit excluded from daily completion)
    expect(calcDailyCompletion([h1, h2, h3], completed, '2026-12-01')).toEqual({
      completed: 1,
      possible: 1,
      percent: 100,
    });

    // Dec 3: h1 & h2 active -> 1/2 = 50%
    expect(calcDailyCompletion([h1, h2, h3], completed, '2026-12-03')).toEqual({
      completed: 1,
      possible: 2,
      percent: 50,
    });

    // Nov 30: nothing active -> percent is null (never 0%)
    expect(calcDailyCompletion([h1, h2, h3], completed, '2026-11-30')).toEqual({
      completed: 0,
      possible: 0,
      percent: null,
    });
  });

  it('does NOT let future days lower monthly completion score', () => {
    const h1 = makeHabit({ id: 'h1', name: 'Deep Study', created_at: '2026-12-01' });
    const h2 = makeHabit({ id: 'h2', name: 'Flashcards', created_at: '2026-12-01' });
    // Through Dec 5: 5 days × 2 habits = 10 possible ticks. Ticked 7 times -> 70%
    const completed = buildCompletedSet([
      ...makeLogs('h1', ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']),
      ...makeLogs('h2', ['2026-12-01', '2026-12-02']),
    ]);

    const s1 = calcHabitMonthStats(h1, days, weeks, completed, today);
    const s2 = calcHabitMonthStats(h2, days, weeks, completed, today);

    expect(s1.goal).toBe(31);
    expect(s1.possibleUpToToday).toBe(5);
    expect(s1.completed).toBe(5);
    expect(s1.percent).toBe(100);

    expect(s2.possibleUpToToday).toBe(5);
    expect(s2.completed).toBe(2);
    expect(s2.percent).toBe(40);

    const monthly = calcMonthlyCompletion([s1, s2]);
    expect(monthly).toEqual({ completed: 7, possible: 10, percent: 70 });
  });

  it('preserves streak when today is unticked until the day ends', () => {
    const h1 = makeHabit({ id: 'h1', name: 'Notes Review', created_at: '2026-12-01' });
    // Ticked Dec 2, 3, 4; Dec 5 (today) NOT ticked yet -> streak should still be 3!
    const completed = buildCompletedSet(makeLogs('h1', ['2026-12-02', '2026-12-03', '2026-12-04']));
    expect(calcHabitStreak(h1, completed, today)).toBe(3);

    // Once today IS ticked -> streak becomes 4
    const completedWithToday = buildCompletedSet(makeLogs('h1', ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']));
    expect(calcHabitStreak(h1, completedWithToday, today)).toBe(4);

    // If yesterday (Dec 4) is missed AND today unticked -> streak is 0
    const broken = buildCompletedSet(makeLogs('h1', ['2026-12-01', '2026-12-02', '2026-12-03']));
    expect(calcHabitStreak(h1, broken, today)).toBe(0);
  });

  it('keeps archived habits in past months and hides them from future months', () => {
    const archived = makeHabit({
      id: 'h-arch',
      name: 'Midterm Prep',
      created_at: '2026-11-01',
      archived_at: '2026-11-20',
    });
    const logs = makeLogs('h-arch', ['2026-11-01', '2026-11-02', '2026-11-20']);

    const nov = computeMonthDashboard({
      year: 2026,
      monthIndex: 10,
      today: '2026-12-05',
      habits: [archived],
      logs,
      studySessions: [],
    });
    expect(nov.visibleHabits).toHaveLength(1);
    expect(nov.habitStats[0].completed).toBe(3);
    expect(nov.habitStats[0].possibleUpToToday).toBe(20);

    const dec = computeMonthDashboard({
      year: 2026,
      monthIndex: 11,
      today: '2026-12-05',
      habits: [archived],
      logs,
      studySessions: [],
    });
    expect(dec.visibleHabits).toHaveLength(0);
    expect(dec.monthlyMetric.percent).toBeNull();
  });

  it('calculates weekly completion and top 4 habits accurately', () => {
    const habits = [
      makeHabit({ id: 'a', name: 'A', sort_order: 0 }),
      makeHabit({ id: 'b', name: 'B', sort_order: 1 }),
      makeHabit({ id: 'c', name: 'C', sort_order: 2 }),
      makeHabit({ id: 'd', name: 'D', sort_order: 3 }),
      makeHabit({ id: 'e', name: 'E', sort_order: 4 }),
    ];
    const logs = [
      ...makeLogs('a', ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']), // 100%
      ...makeLogs('b', ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']), // 80%
      ...makeLogs('c', ['2026-12-01', '2026-12-02', '2026-12-03']), // 60%
      ...makeLogs('d', ['2026-12-01', '2026-12-02']), // 40%
      ...makeLogs('e', ['2026-12-01']), // 20%
    ];
    const completed = buildCompletedSet(logs);
    const weekly = calcWeeklyCompletion(habits, completed, '2026-11-30', today);
    // Active days within Nov 30..Dec 5 for habits created Dec 1 = 5 days × 5 habits = 25 possible; 15 done = 60%
    expect(weekly).toEqual({ completed: 15, possible: 25, percent: 60 });

    const dash = computeMonthDashboard({ year: 2026, monthIndex: 11, today, habits, logs, studySessions: [] });
    const top = getTopHabits(dash.habitStats);
    expect(top.map((t) => t.habit.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('maps monthly completion percentages to plant growth stages', () => {
    expect(getPlantStage(null).name).toBe('Dormant Seed');
    expect(getPlantStage(0).name).toBe('Dormant Seed');
    expect(getPlantStage(10).name).toBe('Sprout');
    expect(getPlantStage(35).name).toBe('Seedling');
    expect(getPlantStage(50).name).toBe('Young Plant');
    expect(getPlantStage(72).name).toBe('Flourishing');
    expect(getPlantStage(92).name).toBe('Budding');
    expect(getPlantStage(100).name).toBe('Full Bloom');
  });

  it('applies serverStreaks to daily, weekly, and monthly habits beyond the 90-day client window', () => {
    const dailyHabit = makeHabit({ id: 'h-daily', name: 'Daily Read', created_at: '2026-01-01', frequency: 'daily' });
    const weeklyHabit = makeHabit({ id: 'h-weekly', name: 'Weekly Review', created_at: '2026-01-01', frequency: 'weekly' });
    const monthlyHabit = makeHabit({ id: 'h-monthly', name: 'Monthly Exam', created_at: '2026-01-01', frequency: 'monthly' });

    const dash = computeMonthDashboard({
      year: 2026,
      monthIndex: 11,
      today,
      habits: [dailyHabit, weeklyHabit, monthlyHabit],
      logs: [], // simulate logs older than 90-day window
      studySessions: [],
      serverStreaks: {
        'h-daily': 120,
        'h-weekly': 20,
        'h-monthly': 11,
      },
    });

    expect(dash.habitStats.find((s) => s.habit.id === 'h-daily')?.currentStreak).toBe(120);
    expect(dash.habitStats.find((s) => s.habit.id === 'h-weekly')?.currentStreak).toBe(20);
    expect(dash.habitStats.find((s) => s.habit.id === 'h-monthly')?.currentStreak).toBe(11);
  });

  it('falls back to local streak calculation when serverStreaks is undefined', () => {
    const h1 = makeHabit({ id: 'h1', name: 'Notes Review', created_at: '2026-12-01' });
    const logs = makeLogs('h1', ['2026-12-02', '2026-12-03', '2026-12-04']);

    const dash = computeMonthDashboard({
      year: 2026,
      monthIndex: 11,
      today,
      habits: [h1],
      logs,
      studySessions: [],
      serverStreaks: undefined,
    });

    expect(dash.habitStats[0].currentStreak).toBe(3);
  });

  it('counts ticks made before the habit was created (backfilling)', () => {
    const h = makeHabit({ id: 'h1', name: 'Oracle', created_at: '2026-12-05' });
    const dash = computeMonthDashboard({
      year: 2026,
      monthIndex: 11,
      today,
      habits: [h],
      logs: makeLogs('h1', ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']),
      studySessions: [],
    });
    const stats = dash.habitStats[0];
    expect(stats.currentStreak).toBe(5);
    expect(stats.completed).toBe(5);
    expect(stats.goal).toBe(31);
  });
}); 