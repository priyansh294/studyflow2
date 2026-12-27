import { useEffect, useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';
import type { RatioMetric } from '../types/tracker';
import { formatShortDate } from '../lib/dates';

type FocusMode = 'focus' | 'short_break' | 'long_break';

const FOCUS_MODES: Record<FocusMode, { label: string; minutes: number }> = {
  focus: { label: '25m', minutes: 25 },
  short_break: { label: '5m', minutes: 5 },
  long_break: { label: '15m', minutes: 15 },
};

function formatDuration(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  if (totalMinutes <= 0) return '0m';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface RingCardProps {
  label: string;
  subtitle: string;
  metric: RatioMetric;
  strokeColor: string;
  trackColor: string;
  badgeClass: string;
}

function RingCard({ label, subtitle, metric, strokeColor, trackColor, badgeClass }: RingCardProps) {
  const size = 76;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const hasData = metric.percent !== null && metric.possible > 0;
  const pct = hasData ? Math.min(100, Math.max(0, metric.percent!)) : 0;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <div
      className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
      role="group"
      aria-label={`${label}: ${hasData ? `${pct} percent, ${metric.completed} of ${metric.possible}` : 'No habits to count'}`}
    >
      <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          {hasData && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300 ease-out"
            />
          )}
        </svg>
        <span className="absolute text-base font-bold text-slate-900 tabular-nums">
          {hasData ? `${pct}%` : '—'}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
        <p className="mt-0.5 truncate text-sm font-bold text-slate-900">
          {hasData ? `${metric.completed} / ${metric.possible} ticks` : 'Add a habit'}
        </p>
        <span className={`mt-1.5 inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}>
          {subtitle}
        </span>
      </div>
    </div>
  );
}

interface SummaryRingsProps {
  dailyMetric: RatioMetric;
  dailyRingDate: string | null;
  weeklyMetric: RatioMetric;
  weeklyRingLabel: string | null;
  monthlyMetric: RatioMetric;
  totalStudyHours: number;
  todayStudyHours: number;
  today: string;
  onCompleteFocus: (date: string, totalHours: number) => Promise<void> | void;
}

export function SummaryRings({
  dailyMetric,
  dailyRingDate,
  weeklyMetric,
  weeklyRingLabel,
  monthlyMetric,
  totalStudyHours,
  todayStudyHours,
  today,
  onCompleteFocus,
}: SummaryRingsProps) {
  const [mode, setMode] = useState<FocusMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_MODES.focus.minutes * 60);
  const [running, setRunning] = useState(false);

  const totalDuration = FOCUS_MODES[mode].minutes * 60;
  const pct = ((totalDuration - secondsLeft) / totalDuration) * 100;
  const isIdle = !running && secondsLeft === totalDuration;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          if (mode === 'focus') {
            const nextTotal = Number((todayStudyHours + FOCUS_MODES.focus.minutes / 60).toFixed(2));
            void onCompleteFocus(today, nextTotal);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, todayStudyHours, today, onCompleteFocus]);

  const switchMode = (nextMode: FocusMode) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(FOCUS_MODES[nextMode].minutes * 60);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(FOCUS_MODES[mode].minutes * 60);
  };

  const dailySub = !dailyRingDate
    ? 'Future month'
    : dailyRingDate === today
      ? `Today · ${formatShortDate(dailyRingDate)}`
      : formatShortDate(dailyRingDate);

  const weeklySub = weeklyRingLabel ? `Week ${weeklyRingLabel}` : 'No active week';
  const durationLabel = formatDuration(totalStudyHours);

  const size = 76;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <RingCard
        label="Daily"
        subtitle={dailySub}
        metric={dailyMetric}
        strokeColor="#0d9488"
        trackColor="#ccfbf1"
        badgeClass="bg-teal-50 text-teal-900 border-teal-200"
      />
      <RingCard
        label="Weekly"
        subtitle={weeklySub}
        metric={weeklyMetric}
        strokeColor="#0284c7"
        trackColor="#e0f2fe"
        badgeClass="bg-sky-50 text-sky-900 border-sky-200"
      />
      <RingCard
        label="Monthly"
        subtitle="Up to today"
        metric={monthlyMetric}
        strokeColor="#0f766e"
        trackColor="#e2e8f0"
        badgeClass="bg-slate-100 text-slate-800 border-slate-200"
      />

      {/* Inline Focus Hours + Pomodoro Timer Card */}
      <div
        className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
        role="group"
        aria-label={`Focus hours: ${durationLabel} logged. Inline Pomodoro timer.`}
      >
        <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={mode === 'focus' ? '#ccfbf1' : mode === 'short_break' ? '#e0f2fe' : '#e0e7ff'}
              strokeWidth={strokeWidth}
            />
            {!isIdle && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={mode === 'focus' ? '#0d9488' : mode === 'short_break' ? '#0284c7' : '#4f46e5'}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300 ease-out"
              />
            )}
          </svg>
          {isIdle ? (
            <div className="absolute flex flex-col items-center text-teal-800">
              <Clock className="h-4 w-4 mb-0.5" aria-hidden="true" />
              <span className="text-[11px] font-bold tabular-nums">{durationLabel}</span>
            </div>
          ) : (
            <span className="absolute text-sm font-bold text-slate-900 tabular-nums">
              {formatTimer(secondsLeft)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Focus Hours</p>
            <div className="flex items-center gap-0.5">
              {(['focus', 'short_break', 'long_break'] as FocusMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                    mode === m
                      ? 'bg-teal-100 text-teal-900'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {FOCUS_MODES[m].label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-0.5 truncate text-sm font-bold text-slate-900 tabular-nums">
            {durationLabel} logged
          </p>

          <div className="mt-1.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              disabled={secondsLeft === 0}
              className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50 cursor-pointer"
            >
              {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {running ? 'Pause' : 'Start'}
            </button>
            {!isIdle && (
              <button
                type="button"
                onClick={resetTimer}
                aria-label="Reset timer"
                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}