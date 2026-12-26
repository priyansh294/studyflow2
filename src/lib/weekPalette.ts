/**
 * Distinct soft tint palette per week (SRS Section 5):
 * "Use a white background, teal as the main colour, and one soft tint for each week."
 * All text shades meet WCAG 2.1 AA contrast (>= 4.5:1) against their light backgrounds.
 */
export interface WeekTheme {
  name: string;
  bgClass: string;
  headerBgClass: string;
  borderClass: string;
  textClass: string;
  badgeClass: string;
  barHex: string;
  barMutedHex: string;
  checkedHex: string;
  tintHex: string;
  borderHex: string;
}

export const WEEK_THEMES: readonly WeekTheme[] = [
  {
    name: 'Teal',
    bgClass: 'bg-teal-50/75',
    headerBgClass: 'bg-teal-100/80',
    borderClass: 'border-teal-200',
    textClass: 'text-teal-900',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
    barHex: '#0d9488',
    barMutedHex: '#99f6e4',
    checkedHex: '#0f766e',
    tintHex: '#f0fdfa',
    borderHex: '#99f6e4',
  },
  {
    name: 'Sky',
    bgClass: 'bg-sky-50/75',
    headerBgClass: 'bg-sky-100/80',
    borderClass: 'border-sky-200',
    textClass: 'text-sky-900',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    barHex: '#0284c7',
    barMutedHex: '#bae6fd',
    checkedHex: '#0369a1',
    tintHex: '#f0f9ff',
    borderHex: '#bae6fd',
  },
  {
    name: 'Indigo',
    bgClass: 'bg-indigo-50/75',
    headerBgClass: 'bg-indigo-100/80',
    borderClass: 'border-indigo-200',
    textClass: 'text-indigo-900',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    barHex: '#4f46e5',
    barMutedHex: '#c7d2fe',
    checkedHex: '#4338ca',
    tintHex: '#eef2ff',
    borderHex: '#c7d2fe',
  },
  {
    name: 'Amber',
    bgClass: 'bg-amber-50/80',
    headerBgClass: 'bg-amber-100/85',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-900',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    barHex: '#d97706',
    barMutedHex: '#fde68a',
    checkedHex: '#b45309',
    tintHex: '#fffbeb',
    borderHex: '#fde68a',
  },
  {
    name: 'Rose',
    bgClass: 'bg-rose-50/75',
    headerBgClass: 'bg-rose-100/80',
    borderClass: 'border-rose-200',
    textClass: 'text-rose-900',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    barHex: '#e11d48',
    barMutedHex: '#fecdd3',
    checkedHex: '#be123c',
    tintHex: '#fff1f2',
    borderHex: '#fecdd3',
  },
  {
    name: 'Emerald',
    bgClass: 'bg-emerald-50/75',
    headerBgClass: 'bg-emerald-100/80',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-900',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    barHex: '#059669',
    barMutedHex: '#a7f3d0',
    checkedHex: '#047857',
    tintHex: '#ecfdf5',
    borderHex: '#a7f3d0',
  },
] as const;

export function getWeekTheme(weekIndex: number): WeekTheme {
  return WEEK_THEMES[weekIndex % WEEK_THEMES.length];
}

export const MOOD_META = [
  { value: 1, label: 'Rough', emoji: '😫', barHex: '#be123c', bgClass: 'bg-rose-50 text-rose-800 border-rose-200' },
  { value: 2, label: 'Low', emoji: '😕', barHex: '#b45309', bgClass: 'bg-amber-50 text-amber-900 border-amber-200' },
  { value: 3, label: 'Okay', emoji: '😐', barHex: '#475569', bgClass: 'bg-slate-100 text-slate-800 border-slate-300' },
  { value: 4, label: 'Good', emoji: '🙂', barHex: '#0369a1', bgClass: 'bg-sky-50 text-sky-900 border-sky-200' },
  { value: 5, label: 'Great', emoji: '😄', barHex: '#0f766e', bgClass: 'bg-teal-50 text-teal-900 border-teal-200' },
] as const;

export function getMoodMeta(mood: number) {
  return MOOD_META.find((m) => m.value === mood) ?? MOOD_META[2];
}
