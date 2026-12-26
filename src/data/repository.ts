import type {
  DailyCheckin,
  Habit,
  HabitFrequency,
  PeriodTask,
  Reflection,
  StudySession,
  TrackerData,
} from '../types/tracker';

export interface CreateHabitInput {
  name: string;
  frequency: HabitFrequency;
  goal_target: number | null;
}

export interface UpdateHabitInput {
  id: string;
  name: string;
  frequency: HabitFrequency;
  goal_target: number | null;
}

export interface TrackerRepository {
  mode: 'local' | 'supabase';
  loadAll(monthStart: string, rangeEnd: string): Promise<TrackerData>;
  loadStreaks?(asOf: string): Promise<Record<string, number>>;
  createHabit(input: CreateHabitInput, sortOrder: number): Promise<Habit>;
  createHabitsBulk(inputs: CreateHabitInput[], startSortOrder: number): Promise<Habit[]>;
  updateHabit(input: UpdateHabitInput): Promise<Habit>;
  reorderHabits(orderedIds: string[]): Promise<void>;
  setHabitArchived(id: string, archivedAt: string | null): Promise<Habit>;
  deleteHabit(id: string): Promise<void>;
  setHabitLog(habitId: string, logDate: string, completed: boolean): Promise<void>;
  createTask(input: { title: string; period_type: 'weekly' | 'monthly'; period_start: string }, sortOrder: number): Promise<PeriodTask>;
  toggleTask(id: string, isDone: boolean): Promise<PeriodTask>;
  deleteTask(id: string): Promise<void>;
  upsertCheckin(checkinDate: string, mood: number | null, sleepHours: number | null): Promise<DailyCheckin>;
  deleteCheckin(checkinDate: string): Promise<void>;
  upsertReflection(monthStart: string, note: string): Promise<Reflection>;
  upsertStudyHours(studyDate: string, hours: number, source?: StudySession['source']): Promise<StudySession>;
  resetDemoData?(): Promise<void>;
  clearAllDemoData?(): Promise<void>;
}