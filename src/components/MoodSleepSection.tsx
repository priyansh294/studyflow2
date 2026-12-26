import { useEffect, useMemo, useState } from 'react';
import { Lock, Moon, Trash2 } from 'lucide-react';
import type { DailyCheckin, MonthDay } from '../types/tracker';
import { formatShortDate } from '../lib/dates';
import { MOOD_META, getMoodMeta } from '../lib/weekPalette';

interface MoodSleepSectionProps {
  days: MonthDay[];
  checkins: DailyCheckin[];
  monthStart: string;
  monthEnd: string;
  today: string;
  onSaveCheckin: (date: string, mood: number | null, sleepHours: number | null) => Promise<void>;
  onDeleteCheckin: (date: string) => Promise<void>;
}

export function MoodSleepSection({
  days,
  checkins,
  monthStart,
  monthEnd,
  today,
  onSaveCheckin,
  onDeleteCheckin,
}: MoodSleepSectionProps) {
  const defaultDate = useMemo(() => {
    if (today >= monthStart && today <= monthEnd) return today;
    const pastDays = days.filter((d) => !d.isFuture);
    return pastDays.length > 0 ? pastDays[pastDays.length - 1].date : monthStart;
  }, [today, monthStart, monthEnd, days]);

  const [selectedDate, setSelectedDate] = useState(defaultDate);
  const [mood, setMood] = useState<number | null>(null);
  const [sleepInput, setSleepInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedDate(defaultDate);
  }, [defaultDate]);

  const monthCheckins = useMemo(
    () =>
      checkins
        .filter((c) => c.checkin_date >= monthStart && c.checkin_date <= monthEnd)
        .sort((a, b) => a.checkin_date.localeCompare(b.checkin_date)),
    [checkins, monthStart, monthEnd],
  );

  const checkinMap = useMemo(() => {
    const m = new Map<string, DailyCheckin>();
    for (const c of monthCheckins) m.set(c.checkin_date, c);
    return m;
  }, [monthCheckins]);

  useEffect(() => {
    const existing = checkinMap.get(selectedDate);
    setMood(existing?.mood ?? null);
    setSleepInput(existing?.sleep_hours !== null && existing?.sleep_hours !== undefined ? String(existing.sleep_hours) : '');
  }, [selectedDate, checkinMap]);

  const nonFutureDays = useMemo(() => days.filter((d) => !d.isFuture), [days]);

  // Mood distribution counts (FR-11)
  const moodCounts = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    let total = 0;
    for (const c of monthCheckins) {
      if (c.mood !== null && c.mood >= 1 && c.mood <= 5) {
        counts[c.mood - 1]++;
        total++;
      }
    }
    return { counts, total, max: Math.max(1, ...counts) };
  }, [monthCheckins]);

  // Sleep trend series (FR-11)
  const sleepStats = useMemo(() => {
    const points = monthCheckins
      .filter((c) => c.sleep_hours !== null)
      .map((c) => ({
        date: c.checkin_date,
        day: Number(c.checkin_date.slice(8, 10)),
        hours: c.sleep_hours!,
      }));
    const avg = points.length > 0
      ? Number((points.reduce((s, p) => s + p.hours, 0) / points.length).toFixed(1))
      : null;
    return { points, avg };
  }, [monthCheckins]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSleep = sleepInput.trim() === '' ? null : Number(sleepInput);
    if (parsedSleep !== null && (Number.isNaN(parsedSleep) || parsedSleep < 0 || parsedSleep > 24)) {
      return;
    }
    if (mood === null && parsedSleep === null) return;
    setSaving(true);
    try {
      await onSaveCheckin(selectedDate, mood, parsedSleep);
    } finally {
      setSaving(false);
    }
  };

  const hasSelectedEntry = checkinMap.has(selectedDate);

  // SVG coordinates for sleep trend chart
  const chartW = 360;
  const chartH = 136;
  const padL = 28;
  const padR = 10;
  const padT = 12;
  const padB = 22;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxDay = days.length || 31;
  const minH = 3;
  const maxH = 11;

  const toX = (day: number) => padL + ((day - 1) / Math.max(1, maxDay - 1)) * innerW;
  const toY = (hrs: number) => {
    const clamped = Math.max(minH, Math.min(maxH, hrs));
    return padT + ((maxH - clamped) / (maxH - minH)) * innerH;
  };

  const linePath = sleepStats.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(p.day).toFixed(1)},${toY(p.hours).toFixed(1)}`)
    .join(' ');
  const areaPath =
    sleepStats.points.length >= 2
      ? `${linePath} L${toX(sleepStats.points[sleepStats.points.length - 1].day).toFixed(1)},${(padT + innerH).toFixed(1)} L${toX(sleepStats.points[0].day).toFixed(1)},${(padT + innerH).toFixed(1)} Z`
      : '';

  return (
    <section aria-label="Private mood and sleep tracking" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
            Mood &amp; Sleep
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Private — never shared
            </span>
          </h2>
          <p className="text-xs text-slate-600">
            Track daily energy and rest alongside your study consistency. You can delete any entry at any time.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Daily Mood & Sleep Entry */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 font-display">Log Check-in</h3>
              <label htmlFor="checkin-date" className="sr-only">
                Select check-in date
              </label>
              <select
                id="checkin-date"
                value={selectedDate}
                disabled={nonFutureDays.length === 0}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                {nonFutureDays.length === 0 ? (
                  <option value={monthStart}>Future month</option>
                ) : (
                  [...nonFutureDays].reverse().map((d) => (
                    <option key={d.date} value={d.date}>
                      {formatShortDate(d.date)}{d.isToday ? ' (Today)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Mood (1 to 5)
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {MOOD_META.map((m) => {
                  const active = mood === m.value;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setMood(active ? null : m.value)}
                      aria-pressed={active}
                      aria-label={`Mood ${m.value} out of 5: ${m.label}`}
                      className={`flex flex-col items-center justify-center rounded-xl border py-2 px-1 transition-colors cursor-pointer ${
                        active
                          ? 'border-teal-700 bg-teal-50 ring-1 ring-teal-700'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-lg leading-none" aria-hidden="true">{m.emoji}</span>
                      <span className="mt-1 text-[10px] font-semibold text-slate-800">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="sleep-hours-input" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                <Moon className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                Sleep Hours (0–24)
              </label>
              <input
                id="sleep-hours-input"
                type="number"
                min={0}
                max={24}
                step={0.25}
                value={sleepInput}
                onChange={(e) => setSleepInput(e.target.value)}
                placeholder="e.g., 7.5"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
            {hasSelectedEntry ? (
              <button
                type="button"
                onClick={() => void onDeleteCheckin(selectedDate)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete entry
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">Not logged yet</span>
            )}
            <button
              type="submit"
              disabled={saving || nonFutureDays.length === 0 || (mood === null && sleepInput.trim() === '')}
              className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save check-in'}
            </button>
          </div>
        </form>

        {/* Card 2: Mood Distribution Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 font-display">Mood Distribution</h3>
            <span className="text-[11px] font-medium text-slate-600 tabular-nums">
              {moodCounts.total} {moodCounts.total === 1 ? 'day' : 'days'}
            </span>
          </div>

          {moodCounts.total === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-600">
              Log your first daily mood to see the distribution.
            </div>
          ) : (
            <ul className="flex flex-1 flex-col justify-center gap-2.5" aria-label="Mood counts for the month">
              {[...MOOD_META].reverse().map((m) => {
                const count = moodCounts.counts[m.value - 1];
                const barWidth = Math.round((count / moodCounts.max) * 100);
                const share = Math.round((count / moodCounts.total) * 100);
                return (
                  <li key={m.value} className="flex items-center gap-2.5 text-xs">
                    <span className="w-[72px] shrink-0 font-semibold text-slate-800 flex items-center gap-1">
                      <span aria-hidden="true">{m.emoji}</span>
                      {m.label}
                    </span>
                    <div className="h-5 flex-1 overflow-hidden rounded-lg bg-slate-100">
                      <div
                        style={{ width: `${count > 0 ? Math.max(6, barWidth) : 0}%`, backgroundColor: m.barHex }}
                        className="h-full rounded-lg transition-all duration-300"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="w-[54px] shrink-0 text-right tabular-nums text-slate-700 font-medium">
                      {count} ({share}%)
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Card 3: Sleep Trend Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-slate-900 font-display">Sleep Trend</h3>
            <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-900 tabular-nums">
              {sleepStats.avg !== null ? `Avg ${sleepStats.avg}h` : 'No data'}
            </span>
          </div>

          {sleepStats.points.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-600">
              Log your sleep hours to chart your monthly trend.
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-center">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-auto"
                role="img"
                aria-label={`Sleep trend line chart showing ${sleepStats.points.length} entries with average ${sleepStats.avg} hours`}
              >
                {/* 7-9h healthy sleep band */}
                <rect
                  x={padL}
                  y={toY(9)}
                  width={innerW}
                  height={toY(7) - toY(9)}
                  fill="#ecfdf5"
                />
                {[10, 8, 6, 4].map((h) => (
                  <g key={h}>
                    <line
                      x1={padL}
                      y1={toY(h)}
                      x2={chartW - padR}
                      y2={toY(h)}
                      stroke="#e2e8f0"
                      strokeDasharray={h === 8 ? 'none' : '3 3'}
                    />
                    <text
                      x={padL - 5}
                      y={toY(h) + 3}
                      textAnchor="end"
                      fontSize="9"
                      fill="#64748b"
                    >
                      {h}h
                    </text>
                  </g>
                ))}
                {areaPath && <path d={areaPath} fill="#4f46e5" fillOpacity="0.1" />}
                {sleepStats.points.length >= 2 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}
                {sleepStats.points.map((p) => (
                  <circle
                    key={p.date}
                    cx={toX(p.day)}
                    cy={toY(p.hours)}
                    r="3.2"
                    fill="#ffffff"
                    stroke="#4338ca"
                    strokeWidth="2"
                  >
                    <title>{`${formatShortDate(p.date)}: ${p.hours}h`}</title>
                  </circle>
                ))}
                {[1, 10, 20, maxDay].map((d) => (
                  <text
                    key={d}
                    x={toX(d)}
                    y={chartH - 5}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#64748b"
                  >
                    {d}
                  </text>
                ))}
              </svg>
              <p className="mt-1 text-[11px] text-slate-600 text-center">
                Shaded band highlights 7–9 hours recommended rest
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Compact recent entries list with delete action */}
      {monthCheckins.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
          <p className="text-xs font-semibold text-slate-700 mb-2">
            Recent private entries ({monthCheckins.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {[...monthCheckins].reverse().slice(0, 8).map((c) => {
              const meta = c.mood !== null ? getMoodMeta(c.mood) : null;
              return (
                <div
                  key={c.checkin_date}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDate(c.checkin_date)}
                    className="font-semibold text-slate-800 hover:text-teal-800 cursor-pointer"
                  >
                    {formatShortDate(c.checkin_date)}
                  </button>
                  {meta && (
                    <span className="text-slate-700">
                      <span aria-hidden="true">{meta.emoji}</span> {meta.label}
                    </span>
                  )}
                  {c.sleep_hours !== null && (
                    <span className="font-medium text-indigo-800 tabular-nums">
                      {c.sleep_hours}h
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => void onDeleteCheckin(c.checkin_date)}
                    aria-label={`Delete check-in for ${formatShortDate(c.checkin_date)}`}
                    className="rounded p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
