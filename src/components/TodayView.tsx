import { Check, Clock, Flame, Lock, Plus } from 'lucide-react';
import type { DailyCheckin, HabitMonthStats, RatioMetric } from '../types/tracker';
import { isHabitActiveOnDate } from '../lib/calculations';
import { formatLongDate } from '../lib/dates';
import { MOOD_META } from '../lib/weekPalette';

interface TodayViewProps {
  today: string;
  habitStats: HabitMonthStats[];
  completedSet: Set<string>;
  dailyMetric: RatioMetric;
  todayCheckin: DailyCheckin | undefined;
  todayStudyHours: number;
  onToggleTick: (habitId: string, date: string) => void;
  onAddHabit: () => void;
  onQuickMood: (mood: number) => void;
  onEditStudyToday: () => void;
}

/**
 * SRS Section 5 Mobile view:
 * "On phones (360 px wide and up), open on a Today list with large tick buttons."
 */
export function TodayView({
  today,
  habitStats,
  completedSet,
  dailyMetric,
  todayCheckin,
  todayStudyHours,
  onToggleTick,
  onAddHabit,
  onQuickMood,
  onEditStudyToday,
}: TodayViewProps) {
  const activeToday = habitStats.filter((s) => isHabitActiveOnDate(s.habit, today));
  const dailyHabits = activeToday.filter((s) => s.habit.frequency === 'daily');
  const otherHabits = activeToday.filter((s) => s.habit.frequency !== 'daily');

  return (
    <div className="space-y-4">
      {/* Today header card */}
      <section className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">Today</p>
            <h2 className="text-lg font-bold text-slate-900 font-display">
              {formatLongDate(today)}
            </h2>
          </div>
          <div className="rounded-xl bg-white px-3 py-1.5 text-center border border-teal-200 shadow-2xs">
            <p className="text-lg font-bold leading-none text-teal-800 tabular-nums">
              {dailyMetric.percent === null ? '—' : `${dailyMetric.percent}%`}
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-600 tabular-nums">
              {dailyMetric.possible > 0 ? `${dailyMetric.completed}/${dailyMetric.possible} daily` : 'No daily'}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        {dailyMetric.possible > 0 && (
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/90" aria-hidden="true">
            <div
              className="h-full rounded-full bg-teal-700 transition-all duration-300"
              style={{ width: `${dailyMetric.percent ?? 0}%` }}
            />
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onEditStudyToday}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-teal-200 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Study today: <span className="tabular-nums font-bold">{todayStudyHours}h</span>
          </button>
          <button
            type="button"
            onClick={onAddHabit}
            className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add habit
          </button>
        </div>
      </section>

      {/* Large one-tap daily habit buttons */}
      <section aria-label="Daily habits for today" className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 px-1">
          Daily Habits ({dailyHabits.length})
        </h3>
        {dailyHabits.map((stat) => {
          const checked = completedSet.has(`${stat.habit.id}|${today}`);
          return (
            <button
              key={stat.habit.id}
              type="button"
              onClick={() => onToggleTick(stat.habit.id, today)}
              aria-pressed={checked}
              className={`flex w-full min-h-[58px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                checked
                  ? 'border-teal-300 bg-teal-50/80'
                  : 'border-slate-200 bg-white hover:border-teal-300'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
                    checked
                      ? 'border-teal-700 bg-teal-700 text-white animate-tick-pop'
                      : 'border-slate-300 bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {checked && <Check className="h-5 w-5 stroke-[3]" />}
                </span>
                <div className="min-w-0">
                  <p
                    className={`truncate text-sm font-semibold ${
                      checked ? 'text-teal-950' : 'text-slate-900'
                    }`}
                  >
                    {stat.habit.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                    <span>
                      {stat.completed}/{stat.possibleUpToToday} this month ({stat.percent ?? 0}%)
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-medium text-amber-800">
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      {stat.currentStreak}d
                    </span>
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold ${
                  checked ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {checked ? 'Done' : 'Tap'}
              </span>
            </button>
          );
        })}
      </section>

      {/* Weekly & Monthly habits */}
      {otherHabits.length > 0 && (
        <section aria-label="Weekly and monthly habits" className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 px-1">
            Weekly &amp; Monthly ({otherHabits.length})
          </h3>
          {otherHabits.map((stat) => {
            const checked = completedSet.has(`${stat.habit.id}|${today}`);
            return (
              <button
                key={stat.habit.id}
                type="button"
                onClick={() => onToggleTick(stat.habit.id, today)}
                aria-pressed={checked}
                className={`flex w-full min-h-[54px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                  checked
                    ? 'border-sky-300 bg-sky-50/80'
                    : 'border-slate-200 bg-white hover:border-sky-300'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
                      checked
                        ? 'border-sky-700 bg-sky-700 text-white animate-tick-pop'
                        : 'border-slate-300 bg-white'
                    }`}
                    aria-hidden="true"
                  >
                    {checked && <Check className="h-4 w-4 stroke-[3]" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {stat.habit.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 capitalize tabular-nums">
                      {stat.habit.frequency} · {stat.completed}/{stat.goal} goal
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                  {stat.habit.frequency}
                </span>
              </button>
            );
          })}
        </section>
      )}

      {/* Quick private mood selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Quick Mood Check-in
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
            <Lock className="h-2.5 w-2.5" aria-hidden="true" /> Private
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {MOOD_META.map((m) => {
            const active = todayCheckin?.mood === m.value;
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => onQuickMood(m.value)}
                aria-pressed={active}
                className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-center transition-colors cursor-pointer ${
                  active
                    ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-600'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span className="text-xl leading-none" aria-hidden="true">{m.emoji}</span>
                <span className="mt-1 text-[10px] font-semibold text-slate-800">{m.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
