import { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Flame,
  Pencil,
  Plus,
} from 'lucide-react';
import type {
  DailyCompletionPoint,
  Habit,
  HabitMonthStats,
  MonthDay,
  MonthWeekGroup,
} from '../types/tracker';
import { getWeekTheme } from '../lib/weekPalette';
import { formatShortDate } from '../lib/dates';

interface HabitGridProps {
  days: MonthDay[];
  weeks: MonthWeekGroup[];
  habitStats: HabitMonthStats[];
  completedSet: Set<string>;
  dailySeries: DailyCompletionPoint[];
  totalStudyHours: number;
  archivedOtherHabits: Habit[];
  onToggleTick: (habitId: string, date: string) => void;
  onEditHabit: (habit: Habit) => void;
  onReorderHabits: (orderedIds: string[]) => void;
  onSetArchived: (habit: Habit, archive: boolean) => void;
  onAddHabit: () => void;
  onEditStudyDate: (date: string) => void;
}

const FREQ_BADGE: Record<Habit['frequency'], { label: string; cls: string }> = {
  daily: { label: 'D', cls: 'bg-teal-100 text-teal-900 border-teal-200' },
  weekly: { label: 'W', cls: 'bg-sky-100 text-sky-900 border-sky-200' },
  monthly: { label: 'M', cls: 'bg-indigo-100 text-indigo-900 border-indigo-200' },
};

export function HabitGrid({
  days,
  weeks,
  habitStats,
  completedSet,
  dailySeries,
  totalStudyHours,
  archivedOtherHabits,
  onToggleTick,
  onEditHabit,
  onReorderHabits,
  onSetArchived,
  onAddHabit,
  onEditStudyDate,
}: HabitGridProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [showArchivedPanel, setShowArchivedPanel] = useState(false);

  const studyMap = new Map(dailySeries.map((d) => [d.date, d.studyHours]));
  const dailyPctMap = new Map(dailySeries.map((d) => [d.date, d]));

  const moveRow = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= habitStats.length) return;
    const ids = habitStats.map((s) => s.habit.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    onReorderHabits(ids);
  };

  const handleDrop = (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;
    const ids = habitStats.map((s) => s.habit.id);
    const fromIdx = ids.indexOf(draggingId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    setDraggingId(null);
    onReorderHabits(ids);
  };

  return (
    <section
      aria-label="Monthly habit tracker grid"
      className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 font-display">
            Monthly Habit Grid
          </h2>
          <p className="text-xs text-slate-600">
            One tap ticks today&apos;s habit. Past and future dates are locked. Scroll sideways on small screens.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {archivedOtherHabits.length > 0 && (
            <button
              type="button"
              onClick={() => setShowArchivedPanel((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Archived ({archivedOtherHabits.length})
            </button>
          )}
          <button
            type="button"
            onClick={onAddHabit}
            className="inline-flex items-center gap-1 rounded-lg bg-teal-50 border border-teal-200 px-2.5 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add row
          </button>
        </div>
      </div>

      {/* Horizontal scroll container with sticky habit names column */}
      <div className="overflow-x-auto grid-scroll">
        <table className="w-full border-collapse text-left">
          <thead>
            {/* Week group header row */}
            <tr className="border-b border-slate-200">
              <th
                scope="col"
                className="sticky left-0 z-20 min-w-[168px] max-w-[230px] sm:min-w-[228px] border-r border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600"
              >
                Habits ({habitStats.length})
              </th>
              {weeks.map((week) => {
                const theme = getWeekTheme(week.weekIndex);
                return (
                  <th
                    key={week.isoWeekStart}
                    scope="colgroup"
                    colSpan={week.days.length}
                    className={`border-r border-slate-200 px-1 py-1 text-center text-[11px] font-bold tracking-wide ${theme.headerBgClass} ${theme.textClass}`}
                  >
                    {week.label}{' '}
                    <span className="font-normal opacity-80 hidden sm:inline">
                      ({formatShortDate(week.days[0].date)})
                    </span>
                  </th>
                );
              })}
              <th
                scope="colgroup"
                colSpan={4}
                className="bg-slate-100 px-2 py-1 text-center text-[11px] font-bold uppercase tracking-wide text-slate-700 border-l border-slate-200"
              >
                Progress
              </th>
            </tr>

            {/* Day numbers + weekday header row */}
            <tr className="border-b border-slate-200 text-[11px]">
              <th
                scope="col"
                className="sticky left-0 z-20 border-r border-slate-200 bg-white px-3 py-1.5 text-slate-500 font-medium"
              >
                Drag or use arrows to reorder
              </th>
              {days.map((day) => {
                const theme = getWeekTheme(day.weekIndex);
                const isWeekEnd =
                  day.dayOfWeek === 0 || day.dayOfMonth === days.length;
                return (
                  <th
                    key={day.date}
                    scope="col"
                    className={`min-w-[30px] w-[30px] px-0 py-1.5 text-center font-medium tabular-nums ${
                      day.isToday
                        ? 'bg-teal-700 text-white font-bold'
                        : `${theme.bgClass} ${theme.textClass}`
                    } ${isWeekEnd ? 'border-r border-slate-200' : 'border-r border-slate-200/40'}`}
                  >
                    <div className="text-[10px] leading-none opacity-85" aria-hidden="true">
                      {day.weekdayLetter}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-none">{day.dayOfMonth}</div>
                    <span className="sr-only">
                      {formatShortDate(day.date)}
                      {day.isToday ? ' (Today)' : ''}
                      {day.isFuture ? ' (Future, locked)' : !day.isToday ? ' (Past, locked)' : ''}
                    </span>
                  </th>
                );
              })}
              <th scope="col" className="min-w-[44px] bg-slate-50 px-1.5 py-1.5 text-center font-semibold text-slate-700 border-l border-slate-200">
                Goal
              </th>
              <th scope="col" className="min-w-[44px] bg-slate-50 px-1.5 py-1.5 text-center font-semibold text-slate-700">
                Done
              </th>
              <th scope="col" className="min-w-[48px] bg-slate-50 px-1.5 py-1.5 text-center font-semibold text-slate-700">
                %
              </th>
              <th scope="col" className="min-w-[56px] bg-slate-50 px-1.5 py-1.5 text-center font-semibold text-slate-700">
                Streak
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200/80 text-xs">
            {habitStats.map((stat, rowIdx) => {
              const { habit } = stat;
              const freq = FREQ_BADGE[habit.frequency];
              const isArchived = Boolean(habit.archived_at);

              return (
                <tr
                  key={habit.id}
                  draggable={!isArchived}
                  onDragStart={() => setDraggingId(habit.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(habit.id)}
                  onDragEnd={() => setDraggingId(null)}
                  className={`group transition-colors hover:bg-slate-50/70 ${
                    draggingId === habit.id ? 'opacity-50' : ''
                  } ${isArchived ? 'bg-slate-50/50' : 'bg-white'}`}
                >
                  {/* Sticky Habit Name & Actions */}
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 border-r border-slate-200 px-2.5 py-2 font-normal ${
                      isArchived ? 'bg-slate-50' : 'bg-white group-hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          title={`${habit.frequency} habit`}
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${freq.cls}`}
                        >
                          {freq.label}
                        </span>
                        <span
                          className={`truncate text-xs font-semibold ${
                            isArchived ? 'text-slate-500 line-through' : 'text-slate-900'
                          }`}
                          title={habit.name}
                        >
                          {habit.name}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => moveRow(rowIdx, -1)}
                          disabled={rowIdx === 0}
                          aria-label={`Move ${habit.name} up`}
                          className="hidden sm:inline-flex h-5 w-5 items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRow(rowIdx, 1)}
                          disabled={rowIdx === habitStats.length - 1}
                          aria-label={`Move ${habit.name} down`}
                          className="hidden sm:inline-flex h-5 w-5 items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditHabit(habit)}
                          aria-label={`Edit ${habit.name}`}
                          className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetArchived(habit, !isArchived)}
                          aria-label={isArchived ? `Restore ${habit.name}` : `Archive ${habit.name}`}
                          title={isArchived ? 'Restore habit' : 'Archive habit'}
                          className="hidden sm:inline-flex h-5 w-5 items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                        >
                          {isArchived ? (
                            <ArchiveRestore className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Archive className="h-3 w-3" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </th>

                  {/* Date tick cells — ONLY today is tickable; past & future are locked */}
                  {days.map((day) => {
                    const theme = getWeekTheme(day.weekIndex);
                    const checked = completedSet.has(`${habit.id}|${day.date}`);
                    const isWeekEnd =
                      day.dayOfWeek === 0 || day.dayOfMonth === days.length;
                    const isFuture = day.isFuture;
                    const isPast = !day.isToday && !day.isFuture;
                    const cellLocked = !day.isToday;

                    return (
                      <td
                        key={day.date}
                        className={`p-0 text-center align-middle ${
                          isFuture
                            ? 'future-cell-pattern bg-slate-50'
                            : day.isToday
                              ? 'bg-teal-50/70'
                              : theme.bgClass
                        } ${isWeekEnd ? 'border-r border-slate-200' : 'border-r border-slate-200/40'}`}
                      >
                        <button
                          type="button"
                          disabled={cellLocked}
                          onClick={() => onToggleTick(habit.id, day.date)}
                          aria-pressed={isFuture ? undefined : checked}
                          aria-label={
                            isFuture
                              ? `${habit.name}, ${formatShortDate(day.date)}, future date locked`
                              : isPast
                                ? `${habit.name}, ${formatShortDate(day.date)}: ${checked ? 'completed' : 'not completed'} (past date locked)`
                                : `${habit.name}, ${formatShortDate(day.date)}: ${checked ? 'completed' : 'not completed'}`
                          }
                          className={`flex h-9 w-full min-w-[30px] items-center justify-center transition-colors focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700 ${
                            cellLocked ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-black/5'
                          }`}
                        >
                          {isFuture ? (
                            <span className="h-1 w-1 rounded-full bg-slate-300" aria-hidden="true" />
                          ) : checked ? (
                            <span
                              style={{ backgroundColor: theme.checkedHex }}
                              className={`animate-tick-pop flex h-[22px] w-[22px] items-center justify-center rounded-md text-white shadow-2xs ${
                                isPast ? 'opacity-65' : ''
                              }`}
                            >
                              <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                            </span>
                          ) : (
                            <span
                              className={`h-[20px] w-[20px] rounded-md border bg-white/80 transition-colors ${
                                day.isToday
                                  ? 'border-teal-500 border-dashed'
                                  : 'border-slate-200 opacity-45'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}

                  {/* Progress columns (FR-05: goal, completed count, percentage, current streak) */}
                  <td className="border-l border-slate-200 bg-slate-50/50 px-1.5 py-2 text-center font-medium text-slate-700 tabular-nums">
                    {stat.goal}
                  </td>
                  <td className="bg-slate-50/50 px-1.5 py-2 text-center font-bold text-slate-900 tabular-nums">
                    {stat.completed}
                  </td>
                  <td className="bg-slate-50/50 px-1.5 py-2 text-center font-bold tabular-nums">
                    {stat.percent === null ? (
                      <span className="text-slate-400">—</span>
                    ) : (
                      <span
                        className={
                          stat.percent >= 80
                            ? 'text-teal-800'
                            : stat.percent >= 50
                              ? 'text-sky-800'
                              : 'text-slate-700'
                        }
                      >
                        {stat.percent}%
                      </span>
                    )}
                  </td>
                  <td className="bg-slate-50/50 px-1.5 py-2 text-center tabular-nums">
                    <span
                      className={`inline-flex items-center gap-0.5 font-semibold ${
                        stat.currentStreak > 0 ? 'text-amber-800' : 'text-slate-400'
                      }`}
                      title={`Current streak: ${stat.currentStreak} ${stat.streakUnit}${stat.currentStreak === 1 ? '' : 's'}`}
                    >
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      {stat.currentStreak}
                    </span>
                  </td>
                </tr>
              );
            })}

            {/* FR-15: Study hours from Focus Mode & Progress beside/below habits */}
            <tr className="border-t-2 border-slate-200 bg-teal-50/40">
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-slate-200 bg-teal-50 px-2.5 py-2 text-left"
              >
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-teal-800 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-bold text-teal-950 truncate">
                    Study Hours
                  </span>
                  <span className="hidden sm:inline rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                    Focus
                  </span>
                </div>
              </th>
              {days.map((day) => {
                const hrs = studyMap.get(day.date) ?? 0;
                const isWeekEnd = day.dayOfWeek === 0 || day.dayOfMonth === days.length;
                return (
                  <td
                    key={day.date}
                    className={`p-0 text-center tabular-nums ${
                      day.isFuture ? 'future-cell-pattern bg-slate-50' : ''
                    } ${isWeekEnd ? 'border-r border-slate-200' : 'border-r border-slate-200/40'}`}
                  >
                    <button
                      type="button"
                      disabled={day.isFuture}
                      onClick={() => onEditStudyDate(day.date)}
                      aria-label={
                        day.isFuture
                          ? `${formatShortDate(day.date)} study hours locked`
                          : `${formatShortDate(day.date)}: ${hrs} study hours. Click to edit.`
                      }
                      className={`flex h-8 w-full min-w-[30px] items-center justify-center text-[10px] font-semibold ${
                        day.isFuture
                          ? 'cursor-not-allowed text-slate-300'
                          : hrs > 0
                            ? 'cursor-pointer text-teal-900 hover:bg-teal-100/70'
                            : 'cursor-pointer text-slate-400 hover:bg-teal-100/50'
                      }`}
                    >
                      {day.isFuture ? '' : hrs > 0 ? hrs : '·'}
                    </button>
                  </td>
                );
              })}
              <td colSpan={4} className="border-l border-slate-200 bg-teal-50 px-2 py-2 text-center text-xs font-bold text-teal-900 tabular-nums">
                {totalStudyHours}h total
              </td>
            </tr>

            {/* Daily completion % summary row */}
            <tr className="bg-slate-50/90 text-[10px] font-semibold text-slate-700">
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-[11px] font-semibold text-slate-700"
              >
                Daily %
              </th>
              {days.map((day) => {
                const pt = dailyPctMap.get(day.date);
                const isWeekEnd = day.dayOfWeek === 0 || day.dayOfMonth === days.length;
                return (
                  <td
                    key={day.date}
                    className={`py-1.5 text-center tabular-nums ${
                      isWeekEnd ? 'border-r border-slate-200' : 'border-r border-slate-200/40'
                    } ${day.isFuture ? 'text-slate-300' : ''}`}
                  >
                    {day.isFuture || !pt || pt.percent === null ? '—' : `${pt.percent}`}
                  </td>
                );
              })}
              <td colSpan={4} className="border-l border-slate-200 px-2 py-1.5 text-center text-slate-500 font-medium">
                (Daily habits)
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Legend & archived habits drawer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/60 px-4 py-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-teal-700 text-white">
              <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
            </span>
            Done
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-4 w-4 rounded border border-slate-300 bg-white" aria-hidden="true" />
            Unticked
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-4 w-4 rounded border border-slate-200 future-cell-pattern" aria-hidden="true" />
            Future (locked)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-teal-200 bg-teal-100 text-[9px] font-bold text-teal-900">D</span>
            Daily ·
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-sky-200 bg-sky-100 text-[9px] font-bold text-sky-900">W</span>
            Weekly ·
            <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-indigo-200 bg-indigo-100 text-[9px] font-bold text-indigo-900">M</span>
            Monthly
          </span>
        </div>
      </div>

      {showArchivedPanel && archivedOtherHabits.length > 0 && (
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
          <p className="text-xs font-semibold text-slate-700 mb-2">
            Archived habits from earlier months (preserved in past views):
          </p>
          <ul className="flex flex-wrap gap-2">
            {archivedOtherHabits.map((h) => (
              <li
                key={h.id}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <span className="text-slate-600 line-through">{h.name}</span>
                <button
                  type="button"
                  onClick={() => onSetArchived(h, false)}
                  className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:text-teal-950 cursor-pointer"
                >
                  <ArchiveRestore className="h-3 w-3" aria-hidden="true" />
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}