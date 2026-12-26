import { Award, Flame } from 'lucide-react';
import type { HabitMonthStats } from '../types/tracker';

interface TopHabitsCardProps {
  topHabits: HabitMonthStats[];
}

/** FR-13: Top four habits by completion rate. */
export function TopHabitsCard({ topHabits }: TopHabitsCardProps) {
  return (
    <section
      aria-label="Top four habits by completion rate"
      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <Award className="h-4 w-4" aria-hidden="true" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 font-display">Top 4 Habits</h2>
        </div>
        <span className="text-[11px] font-medium text-slate-600">By completion</span>
      </div>

      {topHabits.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-600">
          Complete habits to see your top performers ranked here.
        </div>
      ) : (
        <ol className="flex flex-1 flex-col justify-between gap-2.5">
          {topHabits.map((stat, idx) => {
            const pct = stat.percent ?? 0;
            return (
              <li key={stat.habit.id} className="rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        idx === 0
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-200 text-slate-800'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate text-xs font-semibold text-slate-900">
                      {stat.habit.name}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-teal-800 tabular-nums">
                    {pct}%
                  </span>
                </div>

                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
                  <span className="tabular-nums">
                    {stat.completed} / {stat.possibleUpToToday} so far
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-medium text-amber-800">
                    <Flame className="h-3 w-3" aria-hidden="true" />
                    {stat.currentStreak} {stat.streakUnit}{stat.currentStreak === 1 ? '' : 's'}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
