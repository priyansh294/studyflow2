import type { DailyCheckin, HabitMonthStats, MonthDay, StudySession } from '../types/tracker';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Generate RFC-4180 CSV with UTF-8 BOM for clean spreadsheet import (FR-17). */
export function buildMonthCsv(params: {
  monthLabel: string;
  days: MonthDay[];
  habitStats: HabitMonthStats[];
  completedSet: Set<string>;
  studySessions: StudySession[];
  checkins: DailyCheckin[];
  includePrivateCheckins: boolean;
}): string {
  const { monthLabel, days, habitStats, completedSet, studySessions, checkins, includePrivateCheckins } = params;
  const lines: string[] = [];

  const header = [
    'Habit',
    'Frequency',
    'Status',
    ...days.map((d) => `${d.date} (${d.weekdayShort})`),
    'Goal',
    'Completed',
    'Completion %',
    'Streak',
  ];
  lines.push(header.map(escapeCsvCell).join(','));

  for (const stat of habitStats) {
    const row = [
      stat.habit.name,
      stat.habit.frequency,
      stat.habit.archived_at ? 'Archived' : 'Active',
      ...days.map((d) => {
        if (d.isFuture) return '';
        return completedSet.has(`${stat.habit.id}|${d.date}`) ? '1' : '0';
      }),
      stat.goal,
      stat.completed,
      stat.percent === null ? '' : `${stat.percent}%`,
      `${stat.currentStreak} ${stat.streakUnit}${stat.currentStreak === 1 ? '' : 's'}`,
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  }

  // Study hours row (FR-15)
  const hoursMap = new Map<string, number>();
  for (const s of studySessions) {
    hoursMap.set(s.study_date, (hoursMap.get(s.study_date) ?? 0) + Number(s.hours || 0));
  }
  const totalHours = days.reduce((sum, d) => sum + (hoursMap.get(d.date) ?? 0), 0);
  lines.push(
    [
      'Study Hours (Focus Mode)',
      'metric',
      '',
      ...days.map((d) => (hoursMap.has(d.date) ? Number(hoursMap.get(d.date)!.toFixed(2)) : '')),
      '',
      Number(totalHours.toFixed(2)),
      '',
      '',
    ].map(escapeCsvCell).join(','),
  );

  if (includePrivateCheckins) {
    const checkinMap = new Map<string, DailyCheckin>();
    for (const c of checkins) checkinMap.set(c.checkin_date, c);

    lines.push(
      [
        'Mood (1-5, Private)',
        'metric',
        'Private',
        ...days.map((d) => checkinMap.get(d.date)?.mood ?? ''),
        '',
        '',
        '',
        '',
      ].map(escapeCsvCell).join(','),
    );
    lines.push(
      [
        'Sleep Hours (Private)',
        'metric',
        'Private',
        ...days.map((d) => checkinMap.get(d.date)?.sleep_hours ?? ''),
        '',
        '',
        '',
        '',
      ].map(escapeCsvCell).join(','),
    );
  }

  // Add subtle metadata line
  lines.push('');
  lines.push(escapeCsvCell(`Exported from StudyFlow 2.0 — ${monthLabel}`));

  // UTF-8 BOM for Microsoft Excel compatibility
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadCsvFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
