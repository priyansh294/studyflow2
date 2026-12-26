import type { HabitFrequency } from '../types/tracker';

export interface HabitTemplateItem {
  name: string;
  frequency: HabitFrequency;
  goal_target: number | null;
}

/** FR-16: Starter template for new students setting up StudyFlow 2.0. */
export const STUDY_HABIT_TEMPLATE: readonly HabitTemplateItem[] = [
  { name: 'Deep Study Block (90m)', frequency: 'daily', goal_target: null },
  { name: 'Active Recall / Flashcards', frequency: 'daily', goal_target: null },
  { name: 'Review Lecture Notes', frequency: 'daily', goal_target: null },
  { name: 'Practice Problems', frequency: 'daily', goal_target: null },
  { name: 'Evening Plan for Tomorrow', frequency: 'daily', goal_target: null },
  { name: 'Weekly Mock Quiz', frequency: 'weekly', goal_target: 1 },
  { name: 'Weekly Progress Review', frequency: 'weekly', goal_target: 1 },
  { name: 'Monthly Syllabus Audit', frequency: 'monthly', goal_target: 1 },
] as const;
