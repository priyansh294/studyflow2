import type {
  DailyCompletionPoint,
  Habit,
  HabitLog,
  HabitMonthStats,
  MonthDay,
  MonthWeekGroup,
  PlantStage,
  RatioMetric,
  StudySession,
} from '../types/tracker';
import {
  addDays,
  buildMonthCalendar,
  getIsoWeekEnd,
  getIsoWeekStart,
  getMonthEnd,
  getMonthStart,
  shiftMonth,
  toLocalDateString,
} from './dates';

/** Build a fast lookup Set of `"habitId|YYYY-MM-DD"` for completed logs. */
export function buildCompletedSet(logs: HabitLog[]): Set<string> {
  const set = new Set<string>();
  for (const log of logs) {
    if (log.completed) {
      set.add(`${log.habit_id}|${log.log_date}`);
    }
  }
  return set;
}

export function isLogCompleted(completedSet: Set<string>, habitId: string, dateStr: string): boolean {
  return completedSet.has(`${habitId}|${dateStr}`);
}

/**
- Determine whether a habit is active on a given local YYYY-MM-DD date.
- - Must exist on or before that date (`date >= createdDate`).
- - Archived habits remain visible & counted on days up through their archive date,
-   so past months preserve history accurately.
 */
export function isHabitActiveOnDate(habit: Habit, dateStr: string): boolean {
  const created = toLocalDateString(habit.created_at);
  if (dateStr < created) return false;
  if (habit.archived_at) {
    const archived = toLocalDateString(habit.archived_at);
    if (dateStr > archived) return false;
  }
  return true;
}

/** True if a habit should appear in the given month view (active on at least 1 day of the month). */
export function isHabitVisibleInMonth(habit: Habit, monthStart: string, monthEnd: string): boolean {
  const created = toLocalDateString(habit.created_at);
  if (created > monthEnd) return false;
  if (habit.archived_at) {
    const archived = toLocalDateString(habit.archived_at);
    if (archived < monthStart) return false;
  }
  return true;
}

/** True if a habit is currently unarchived (active today). */
export function isHabitActiveToday(habit: Habit, today: string): boolean {
  return isHabitActiveOnDate(habit, today);
}

/** Count active days for a habit within an inclusive date list. */
export function countActiveDaysInList(habit: Habit, dates: string[]): number {
  let count = 0;
  for (const d of dates) {
    if (isHabitActiveOnDate(habit, d)) count++;
  }
  return count;
}

/**
- Daily completion (SRS Section 4):
- daily habits ticked on a date ÷ daily habits active on that date.
- Returns percent = null when denominator is 0.
 */
export function calcDailyCompletion(
  habits: Habit[],
  completedSet: Set<string>,
  dateStr: string,
): RatioMetric {
  const activeDaily = habits.filter((h) => h.frequency === 'daily' && isHabitActiveOnDate(h, dateStr));
  const possible = activeDaily.length;
  if (possible === 0) return { completed: 0, possible: 0, percent: null };
  let completed = 0;
  for (const h of activeDaily) {
    if (isLogCompleted(completedSet, h.id, dateStr)) completed++;
  }
  return {
    completed,
    possible,
    percent: Math.round((completed / possible) * 100),
  };
}

/**
- Current streak for a habit (SRS Section 4):
- - Daily: consecutive completed active days. An unticked today does NOT break it until the day ends.
- - Weekly: consecutive ISO weeks with at least 1 tick (or goal met). An unticked current week does not break it.
- - Monthly: consecutive months with at least 1 tick. An unticked current month does not break it.
 */
export function calcHabitStreak(
  habit: Habit,
  completedSet: Set<string>,
  today: string,
): number {
  const created = toLocalDateString(habit.created_at);
  const effectiveEnd = habit.archived_at
    ? (toLocalDateString(habit.archived_at) < today ? toLocalDateString(habit.archived_at) : today)
    : today;

  if (effectiveEnd < created) return 0;

  if (habit.frequency === 'daily') {
    let cursor = effectiveEnd;
    // If today is unticked and habit is still active, start counting from yesterday
    if (cursor === today && !isLogCompleted(completedSet, habit.id, today)) {
      cursor = addDays(today, -1);
    }

    let streak = 0;
    let safety = 0;
    while (cursor >= created && safety < 1500) {
      safety++;
      if (!isHabitActiveOnDate(habit, cursor)) break;
      if (isLogCompleted(completedSet, habit.id, cursor)) {
        streak++;
        cursor = addDays(cursor, -1);
      } else {
        break;
      }
    }
    return streak;
  }

  if (habit.frequency === 'weekly') {
    const requiredPerWeek = Math.max(1, habit.goal_target ?? 1);
    const createdWeek = getIsoWeekStart(created);
    let weekStart = getIsoWeekStart(effectiveEnd);
    const currentWeek = getIsoWeekStart(today);

    const countTicksInWeek = (ws: string): number => {
      let c = 0;
      for (let i = 0; i < 7; i++) {
        const d = addDays(ws, i);
        if (d <= today && isLogCompleted(completedSet, habit.id, d)) c++;
      }
      return c;
    };

    if (weekStart === currentWeek && countTicksInWeek(weekStart) < requiredPerWeek) {
      weekStart = addDays(weekStart, -7);
    }

    let streak = 0;
    let safety = 0;
    while (weekStart >= createdWeek && safety < 260) {
      safety++;
      if (countTicksInWeek(weekStart) >= requiredPerWeek) {
        streak++;
        weekStart = addDays(weekStart, -7);
      } else {
        break;
      }
    }
    return streak;
  }

  // monthly
  const requiredPerMonth = Math.max(1, habit.goal_target ?? 1);
  const [ey, em] = effectiveEnd.split('-').map(Number);
  const [ty, tm] = today.split('-').map(Number);
  const [cy, cm] = created.split('-').map(Number);
  const createdMonthStart = getMonthStart(cy, cm - 1);
  const currentMonthStart = getMonthStart(ty, tm - 1);

  let cursor = { year: ey, monthIndex: em - 1 };

  const countTicksInMonth = (y: number, mIdx: number): number => {
    const ms = getMonthStart(y, mIdx);
    const me = getMonthEnd(y, mIdx);
    const end = me < today ? me : today;
    let d = ms;
    let c = 0;
    while (d <= end) {
      if (isLogCompleted(completedSet, habit.id, d)) c++;
      d = addDays(d, 1);
    }
    return c;
  };

  if (getMonthStart(cursor.year, cursor.monthIndex) === currentMonthStart && countTicksInMonth(cursor.year, cursor.monthIndex) < requiredPerMonth) {
    cursor = shiftMonth(cursor.year, cursor.monthIndex, -1);
  }

  let streak = 0;
  let safety = 0;
  while (getMonthStart(cursor.year, cursor.monthIndex) >= createdMonthStart && safety < 120) {
    safety++;
    if (countTicksInMonth(cursor.year, cursor.monthIndex) >= requiredPerMonth) {
      streak++;
      cursor = shiftMonth(cursor.year, cursor.monthIndex, -1);
    } else {
      break;
    }
  }
  return streak;
}

/** Backfilling: a habit starts at its earliest tick if that is before its creation date. */
export function withBackfilledStart(habits: Habit[], logs: HabitLog[]): Habit[] {
  const earliest = new Map<string, string>();
  for (const l of logs) {
    const first = earliest.get(l.habit_id);
    if (l.completed && (!first || l.log_date < first)) earliest.set(l.habit_id, l.log_date);
  }
  return habits.map((h) => {
    const first = earliest.get(h.id);
    return first && first < toLocalDateString(h.created_at) ? { ...h, created_at: first } : h;
  });
}

/** Compute goal, possible-up-to-today, completed, percentage, and streak for one habit in a month. */
export function calcHabitMonthStats(
  habit: Habit,
  days: MonthDay[],
  weeks: MonthWeekGroup[],
  completedSet: Set<string>,
  today: string,
  serverStreaks?: Record<string, number>,
): HabitMonthStats {
  const allDates = days.map((d) => d.date);
  const nonFutureDates = days.filter((d) => !d.isFuture).map((d) => d.date);

  let completed = 0;
  for (const d of nonFutureDates) {
    if (isLogCompleted(completedSet, habit.id, d)) completed++;
  }

  let goal = 0;
  let possibleUpToToday = 0;
  let streakUnit: 'day' | 'week' | 'month' = 'day';

  if (habit.frequency === 'daily') {
    streakUnit = 'day';
    const activeAll = countActiveDaysInList(habit, allDates);
    const activeSoFar = countActiveDaysInList(habit, nonFutureDates);
    goal = habit.goal_target ?? activeAll;
    possibleUpToToday = habit.goal_target
      ? Math.min(habit.goal_target, activeSoFar)
      : activeSoFar;
  } else if (habit.frequency === 'weekly') {
    streakUnit = 'week';
    const targetPerWeek = Math.max(1, habit.goal_target ?? 1);
    const activeWeeks = weeks.filter((w) => w.days.some((d) => isHabitActiveOnDate(habit, d.date)));
    const elapsedWeeks = activeWeeks.filter((w) => w.days.some((d) => !d.isFuture));
    goal = activeWeeks.length * targetPerWeek;
    possibleUpToToday = elapsedWeeks.length * targetPerWeek;
  } else {
    streakUnit = 'month';
    const targetPerMonth = Math.max(1, habit.goal_target ?? 1);
    const activeInMonth = allDates.some((d) => isHabitActiveOnDate(habit, d));
    const startedByToday = nonFutureDates.some((d) => isHabitActiveOnDate(habit, d));
    goal = activeInMonth ? targetPerMonth : 0;
    possibleUpToToday = startedByToday ? targetPerMonth : 0;
  }

  const percent = possibleUpToToday > 0
    ? Math.min(100, Math.round((completed / possibleUpToToday) * 100))
    : null;
  const goalPercent = goal > 0
    ? Math.min(100, Math.round((completed / goal) * 100))
    : null;

  const currentStreak =
    serverStreaks && serverStreaks[habit.id] !== undefined
      ? serverStreaks[habit.id]
      : calcHabitStreak(habit, completedSet, today);

  return {
    habit,
    goal,
    possibleUpToToday,
    completed,
    percent,
    goalPercent,
    currentStreak,
    streakUnit,
  };
}

/**
- Monthly completion (SRS Section 4):
- ticks so far ÷ ticks possible up to today, so future days do not lower the score.
- Uses daily habits (primary tracker grid) + weekly/monthly habits proportionally capped to their target.
 */
export function calcMonthlyCompletion(habitStats: HabitMonthStats[]): RatioMetric {
  let completed = 0;
  let possible = 0;

  for (const s of habitStats) {
    if (s.possibleUpToToday <= 0) continue;
    completed += Math.min(s.completed, s.possibleUpToToday);
    possible += s.possibleUpToToday;
  }

  if (possible === 0) return { completed: 0, possible: 0, percent: null };
  return {
    completed,
    possible,
    percent: Math.round((completed / possible) * 100),
  };
}

/**
- Weekly completion for a given ISO week (Monday start) up to today.
 */
export function calcWeeklyCompletion(
  habits: Habit[],
  completedSet: Set<string>,
  weekStart: string,
  today: string,
): RatioMetric {
  const weekEnd = getIsoWeekEnd(weekStart);
  const weekDates: string[] = [];
  for (let i = 0; i < 7; i++) {
    weekDates.push(addDays(weekStart, i));
  }
  const nonFutureWeekDates = weekDates.filter((d) => d <= today);

  let completed = 0;
  let possible = 0;

  for (const h of habits) {
    if (h.frequency === 'daily') {
      const activeSoFar = nonFutureWeekDates.filter((d) => isHabitActiveOnDate(h, d));
      possible += activeSoFar.length;
      for (const d of activeSoFar) {
        if (isLogCompleted(completedSet, h.id, d)) completed++;
      }
    } else if (h.frequency === 'weekly') {
      const activeInWeek = weekDates.some((d) => isHabitActiveOnDate(h, d)) && weekStart <= today;
      if (!activeInWeek) continue;
      const target = Math.max(1, h.goal_target ?? 1);
      possible += target;
      let ticks = 0;
      for (const d of weekDates) {
        if (d <= today && d <= weekEnd && isLogCompleted(completedSet, h.id, d)) ticks++;
      }
      completed += Math.min(ticks, target);
    }
  }

  if (possible === 0) return { completed: 0, possible: 0, percent: null };
  return {
    completed,
    possible,
    percent: Math.round((completed / possible) * 100),
  };
}

/** Build daily bar chart series for the month including FR-15 study hours. */
export function calcDailySeries(
  habits: Habit[],
  days: MonthDay[],
  completedSet: Set<string>,
  studySessions: StudySession[],
): DailyCompletionPoint[] {
  const hoursByDate = new Map<string, number>();
  for (const s of studySessions) {
    hoursByDate.set(s.study_date, (hoursByDate.get(s.study_date) ?? 0) + Number(s.hours || 0));
  }

  return days.map((day) => {
    const ratio = day.isFuture
      ? { completed: 0, possible: 0, percent: null }
      : calcDailyCompletion(habits, completedSet, day.date);

    return {
      date: day.date,
      dayOfMonth: day.dayOfMonth,
      weekIndex: day.weekIndex,
      isFuture: day.isFuture,
      isToday: day.isToday,
      completed: ratio.completed,
      active: ratio.possible,
      percent: ratio.percent,
      studyHours: Number((hoursByDate.get(day.date) ?? 0).toFixed(2)),
    };
  });
}

/** FR-13: Top four habits by completion rate. */
export function getTopHabits(stats: HabitMonthStats[], limit = 4): HabitMonthStats[] {
  return stats
    .filter((s) => s.percent !== null && s.possibleUpToToday > 0)
    .slice()
    .sort((a, b) => {
      const diffPct = (b.percent ?? 0) - (a.percent ?? 0);
      if (diffPct !== 0) return diffPct;
      if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
      return b.completed - a.completed;
    })
    .slice(0, limit);
}

/** FR-14: Plant growth stages based on monthly completion percentage. */
export const PLANT_STAGES: readonly PlantStage[] = [
  { index: 0, name: 'Dormant Seed', minPercent: 0, maxPercent: 0, description: 'Tick your first habit to awaken your seed.', nextThreshold: 1 },
  { index: 1, name: 'Sprout', minPercent: 1, maxPercent: 19, description: 'First roots are taking hold. Keep showing up!', nextThreshold: 20 },
  { index: 2, name: 'Seedling', minPercent: 20, maxPercent: 39, description: 'Steady shoots emerging from your daily habits.', nextThreshold: 40 },
  { index: 3, name: 'Young Plant', minPercent: 40, maxPercent: 59, description: 'Healthy leaves building real study momentum.', nextThreshold: 60 },
  { index: 4, name: 'Flourishing', minPercent: 60, maxPercent: 79, description: 'Strong canopy — your routine is thriving.', nextThreshold: 80 },
  { index: 5, name: 'Budding', minPercent: 80, maxPercent: 99, description: 'Almost in full bloom! Outstanding consistency.', nextThreshold: 100 },
  { index: 6, name: 'Full Bloom', minPercent: 100, maxPercent: 100, description: 'Peak mastery! Every habit goal blossomed.', nextThreshold: null },
] as const;

export function getPlantStage(percent: number | null): PlantStage {
  if (percent === null || percent <= 0) return PLANT_STAGES[0];
  for (let i = PLANT_STAGES.length - 1; i >= 0; i--) {
    if (percent >= PLANT_STAGES[i].minPercent) return PLANT_STAGES[i];
  }
  return PLANT_STAGES[0];
}

/** Convenience helper returning everything needed for a month dashboard view. */
export function computeMonthDashboard(params: {
  year: number;
  monthIndex: number;
  today: string;
  habits: Habit[];
  logs: HabitLog[];
  studySessions: StudySession[];
  serverStreaks?: Record<string, number>;
}) {
  const { year, monthIndex, today, logs, studySessions, serverStreaks } = params;
  const habits = withBackfilledStart(params.habits, logs);
  const monthStart = getMonthStart(year, monthIndex);
  const monthEnd = getMonthEnd(year, monthIndex);
  const { days, weeks } = buildMonthCalendar(year, monthIndex, today);
  const completedSet = buildCompletedSet(logs);

  const visibleHabits = habits
    .filter((h) => isHabitVisibleInMonth(h, monthStart, monthEnd))
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));

  const habitStats = visibleHabits.map((h) =>
    calcHabitMonthStats(h, days, weeks, completedSet, today, serverStreaks),
  );

  const monthlyMetric = calcMonthlyCompletion(habitStats);
  const dailySeries = calcDailySeries(visibleHabits, days, completedSet, studySessions);

  // Daily ring: today if inside viewed month, otherwise last non-future day in viewed month
  const dailyRingDate =
    today >= monthStart && today <= monthEnd
      ? today
      : monthEnd < today
        ? monthEnd
        : null;
  const dailyMetric: RatioMetric = dailyRingDate
    ? calcDailyCompletion(visibleHabits, completedSet, dailyRingDate)
    : { completed: 0, possible: 0, percent: null };

  // Weekly ring: current ISO week if it overlaps viewed month, otherwise last non-future week
  const currentWeekStart = getIsoWeekStart(today);
  const matchingWeek = weeks.find((w) => w.isoWeekStart === currentWeekStart)
    ?? [...weeks].reverse().find((w) => w.days.some((d) => !d.isFuture))
    ?? null;
  const weeklyMetric: RatioMetric = matchingWeek
    ? calcWeeklyCompletion(visibleHabits, completedSet, matchingWeek.isoWeekStart, today)
    : { completed: 0, possible: 0, percent: null };

  const topHabits = getTopHabits(habitStats, 4);
  const plantStage = getPlantStage(monthlyMetric.percent);
  const totalStudyHours = Number(
    dailySeries.reduce((sum, pt) => sum + pt.studyHours, 0).toFixed(1),
  );

  return {
    monthStart,
    monthEnd,
    days,
    weeks,
    completedSet,
    visibleHabits,
    habitStats,
    dailyMetric,
    dailyRingDate,
    weeklyMetric,
    weeklyRingLabel: matchingWeek ? matchingWeek.label : null,
    monthlyMetric,
    dailySeries,
    topHabits,
    plantStage,
    totalStudyHours,
  };
}