import { useState } from 'react';
import type { DailyCompletionPoint, MonthWeekGroup } from '../types/tracker';
import { getWeekTheme } from '../lib/weekPalette';
import { formatShortDate } from '../lib/dates';

interface DailyBarChartProps {
  series: DailyCompletionPoint[];
  weeks: MonthWeekGroup[];
}

export function DailyBarChart({ series, weeks }: DailyBarChartProps) {
  const [hovered, setHovered] = useState<DailyCompletionPoint | null>(null);

  const hasAnyActiveDay = series.some((pt) => !pt.isFuture && pt.active > 0);

  return (
    <section
      aria-label="Daily completion bar chart"
      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 font-display">Daily Completion</h2>
          <p className="text-xs text-slate-600">
            Completion rate per day, shaded by week. Future days stay blank.
          </p>
        </div>

        {/* Week legend with label + color swatch (never color alone) */}
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Week colour legend">
          {weeks.map((w) => {
            const theme = getWeekTheme(w.weekIndex);
            return (
              <span
                key={w.isoWeekStart}
                className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${theme.badgeClass}`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: theme.barHex }}
                  aria-hidden="true"
                />
                {w.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Live readout strip so hover/focus info is always legible and never clips */}
      <div
        className="mb-3 flex min-h-[28px] items-center justify-between rounded-lg bg-slate-50 px-3 py-1 text-xs text-slate-700"
        aria-live="polite"
      >
        {hovered ? (
          <>
            <span className="font-semibold text-slate-900">
              {formatShortDate(hovered.date)}
              {hovered.isToday ? ' (Today)' : ''}
              {hovered.isFuture ? ' (Upcoming)' : ''}
            </span>
            <span className="tabular-nums font-medium">
              {hovered.isFuture
                ? 'Locked future day'
                : hovered.active === 0
                  ? 'No active daily habits'
                  : `${hovered.completed}/${hovered.active} habits (${hovered.percent}%)`}
              {hovered.studyHours > 0 ? ` · ${hovered.studyHours}h study` : ''}
            </span>
          </>
        ) : (
          <>
            <span className="text-slate-600">Hover or focus any day bar for details</span>
            <span className="hidden sm:inline font-medium text-slate-600">Goal: 100%</span>
          </>
        )}
      </div>

      {!hasAnyActiveDay ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-600">
          Add a daily habit to see your completion bars appear here.
        </div>
      ) : (
        <div className="overflow-x-auto pb-1 grid-scroll">
          <div className="relative min-w-[520px] pt-2">
            {/* Subtle horizontal reference lines */}
            <div className="pointer-events-none absolute inset-x-0 top-2 bottom-6 flex flex-col justify-between" aria-hidden="true">
              {[100, 50, 0].map((val) => (
                <div key={val} className="flex items-center gap-2">
                  <span className="w-7 text-right text-[10px] font-medium text-slate-500 tabular-nums">
                    {val}%
                  </span>
                  <div className="h-px flex-1 border-t border-dashed border-slate-200" />
                </div>
              ))}
            </div>

            {/* Bars */}
            <div className="relative z-10 ml-9 flex h-44 items-end gap-[3px]">
              {series.map((pt) => {
                const theme = getWeekTheme(pt.weekIndex);
                const heightPct = pt.isFuture || pt.percent === null ? 0 : Math.max(pt.percent > 0 ? 4 : 0, pt.percent);
                const isSelected = hovered?.date === pt.date;

                return (
                  <button
                    key={pt.date}
                    type="button"
                    onMouseEnter={() => setHovered(pt)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(pt)}
                    onBlur={() => setHovered(null)}
                    aria-label={
                      pt.isFuture
                        ? `${formatShortDate(pt.date)}, future date`
                        : pt.active === 0
                          ? `${formatShortDate(pt.date)}, no active daily habits`
                          : `${formatShortDate(pt.date)}: ${pt.completed} of ${pt.active} completed, ${pt.percent} percent${pt.studyHours > 0 ? `, ${pt.studyHours} study hours` : ''}`
                    }
                    className={`group relative flex h-full flex-1 flex-col items-center justify-end rounded-t-md focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none ${
                      pt.isToday ? 'ring-1 ring-teal-600/60 bg-teal-50/40' : ''
                    }`}
                  >
                    <div className="flex h-full w-full items-end rounded-t-sm bg-slate-100/60 overflow-hidden">
                      {pt.isFuture ? (
                        <div className="h-full w-full future-cell-pattern" />
                      ) : pt.percent !== null && pt.percent > 0 ? (
                        <div
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: isSelected ? theme.checkedHex : theme.barHex,
                          }}
                          className="w-full rounded-t-sm transition-all duration-200"
                        />
                      ) : (
                        <div className="h-[2px] w-full bg-slate-300" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Day number axis */}
            <div className="ml-9 mt-1 flex gap-[3px]" aria-hidden="true">
              {series.map((pt) => {
                const showLabel = pt.dayOfMonth === 1 || pt.dayOfMonth % 5 === 0 || pt.isToday;
                return (
                  <div
                    key={pt.date}
                    className={`flex-1 text-center text-[10px] tabular-nums ${
                      pt.isToday ? 'font-bold text-teal-800' : 'text-slate-600'
                    }`}
                  >
                    {showLabel ? pt.dayOfMonth : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
