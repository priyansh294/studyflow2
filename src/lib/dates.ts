import type { MonthDay, MonthWeekGroup } from '../types/tracker';

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Format a local Date as YYYY-MM-DD without UTC shifting. */
export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Convert an ISO timestamp (or YYYY-MM-DD string) to local YYYY-MM-DD. */
export function toLocalDateString(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value.slice(0, 10);
  return formatLocalDate(parsed);
}

/** Parse YYYY-MM-DD into a local Date at midnight. */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Today in the user's local timezone as YYYY-MM-DD. */
export function getLocalToday(): string {
  return formatLocalDate(new Date());
}

/** First day of the month for a given date string as YYYY-MM-01. */
export function getMonthStart(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}-01`;
}

/** First day of the month from a YYYY-MM-DD string. */
export function monthStartFromDate(dateStr: string): string {
  const [y, m] = dateStr.split('-');
  return `${y}-${m}-01`;
}

/** Number of days in a month (monthIndex is 0..11). */
export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** Last day of the month as YYYY-MM-DD. */
export function getMonthEnd(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(getDaysInMonth(year, monthIndex))}`;
}

/** Add n days to a local YYYY-MM-DD string. */
export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

/** Add n months to { year, monthIndex } safely. */
export function shiftMonth(year: number, monthIndex: number, delta: number): { year: number; monthIndex: number } {
  const d = new Date(year, monthIndex + delta, 1);
  return { year: d.getFullYear(), monthIndex: d.getMonth() };
}

/** Monday (ISO week start) for a given local YYYY-MM-DD date. */
export function getIsoWeekStart(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  const dow = d.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diffToMonday);
  return formatLocalDate(d);
}

/** Sunday (ISO week end) for a given Monday start string. */
export function getIsoWeekEnd(weekStartStr: string): string {
  return addDays(weekStartStr, 6);
}

/** Month label e.g. "December 2026". */
export function formatMonthLabel(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex]} ${year}`;
}

/** Short label e.g. "Dec 26". */
export function formatShortDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
}

/** Full readable label e.g. "Sat, Dec 26, 2026". */
export function formatLongDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return `${WEEKDAY_SHORT[d.getDay()]}, ${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}

/** Build ordered MonthDay array grouped into Monday-start weeks within a month. */
export function buildMonthCalendar(year: number, monthIndex: number, today: string): {
  days: MonthDay[];
  weeks: MonthWeekGroup[];
} {
  const totalDays = getDaysInMonth(year, monthIndex);
  const days: MonthDay[] = [];
  const weekMap = new Map<string, MonthWeekGroup>();

  for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
    const dateStr = `${year}-${pad2(monthIndex + 1)}-${pad2(dayNum)}`;
    const dt = new Date(year, monthIndex, dayNum);
    const dow = dt.getDay();
    const isoWeekStart = getIsoWeekStart(dateStr);

    let group = weekMap.get(isoWeekStart);
    if (!group) {
      const weekIndex = weekMap.size;
      group = {
        weekIndex,
        label: `W${weekIndex + 1}`,
        isoWeekStart,
        days: [],
      };
      weekMap.set(isoWeekStart, group);
    }

    const day: MonthDay = {
      date: dateStr,
      dayOfMonth: dayNum,
      dayOfWeek: dow,
      weekdayShort: WEEKDAY_SHORT[dow],
      weekdayLetter: WEEKDAY_LETTER[dow],
      weekIndex: group.weekIndex,
      isoWeekStart,
      isToday: dateStr === today,
      isFuture: dateStr > today,
    };

    days.push(day);
    group.days.push(day);
  }

  return { days, weeks: Array.from(weekMap.values()) };
}

/** True if date is strictly after today in local time. */
export function isFutureDate(dateStr: string, today: string = getLocalToday()): boolean {
  return dateStr > today;
}

export function getMonthNames(): readonly string[] {
  return MONTH_NAMES;
}
