export type HabitFrequency = 'daily' | 'weekly' | 'monthly';

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  frequency: HabitFrequency;
  /** Optional custom goal count for the period. Null uses default (active days / 1 per week / 1 per month). */
  goal_target: number | null;
  sort_order: number;
  created_at: string;
  archived_at: string | null;
}

export interface HabitLog {
  habit_id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD in user's local timezone
  completed: boolean;
}

export interface PeriodTask {
  id: string;
  user_id: string;
  title: string;
  period_type: 'weekly' | 'monthly';
  period_start: string; // YYYY-MM-DD (Monday for weekly, 1st of month for monthly)
  is_done: boolean;
  sort_order: number;
  created_at: string;
}

export interface DailyCheckin {
  user_id: string;
  checkin_date: string; // YYYY-MM-DD
  mood: number | null; // 1 to 5
  sleep_hours: number | null; // 0 to 24
}

export interface Reflection {
  id: string;
  user_id: string;
  month_start: string; // YYYY-MM-01
  note: string;
  updated_at: string;
}

export interface StudySession {
  user_id: string;
  study_date: string; // YYYY-MM-DD
  hours: number;
  source: 'focus_mode' | 'progress' | 'manual';
}

export interface TrackerData {
  habits: Habit[];
  logs: HabitLog[];
  tasks: PeriodTask[];
  checkins: DailyCheckin[];
  reflections: Reflection[];
  studySessions: StudySession[];
}

export interface MonthDay {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
  weekdayShort: string; // Mon, Tue, ...
  weekdayLetter: string; // M, T, W...
  weekIndex: number; // 0-based index within the month's Monday-start weeks
  isoWeekStart: string; // Monday YYYY-MM-DD (may fall in previous month)
  isToday: boolean;
  isFuture: boolean;
}

export interface MonthWeekGroup {
  weekIndex: number;
  label: string; // W1, W2, ...
  isoWeekStart: string; // Monday YYYY-MM-DD
  days: MonthDay[];
}

export interface HabitMonthStats {
  habit: Habit;
  goal: number; // total goal for the month (or custom goal)
  possibleUpToToday: number; // denominator up to today
  completed: number;
  percent: number | null; // completed / possibleUpToToday (for display & fairness) or completed / goal
  goalPercent: number | null; // completed / goal
  currentStreak: number;
  streakUnit: 'day' | 'week' | 'month';
}

export interface RatioMetric {
  completed: number;
  possible: number;
  percent: number | null; // null when possible === 0
}

export interface DailyCompletionPoint {
  date: string;
  dayOfMonth: number;
  weekIndex: number;
  isFuture: boolean;
  isToday: boolean;
  completed: number;
  active: number;
  percent: number | null;
  studyHours: number;
}

export interface PlantStage {
  index: number;
  name: string;
  minPercent: number;
  maxPercent: number;
  description: string;
  nextThreshold: number | null;
}

export type MobileTab = 'today' | 'grid' | 'insights' | 'tasks';
