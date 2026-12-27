import { Clock } from 'lucide-react';
import type { RatioMetric } from '../types/tracker';
import { formatShortDate } from '../lib/dates';

function formatDuration(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  if (totalMinutes <= 0) return '0m';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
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
  today: string;
  onLogStudyHours: () => void;
}

export function SummaryRings({
  dailyMetric,
  dailyRingDate,
  weeklyMetric,
  weeklyRingLabel,
  monthlyMetric,
  totalStudyHours,
  today,
  onLogStudyHours,
}: SummaryRingsProps) {
  const dailySub = !dailyRingDate
    ? 'Future month'
    : dailyRingDate === today
      ? `Today · ${formatShortDate(dailyRingDate)}`
      : formatShortDate(dailyRingDate);

  const weeklySub = weeklyRingLabel ? `Week ${weeklyRingLabel}` : 'No active week';
  const durationLabel = formatDuration(totalStudyHours);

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
      <button
        type="button"
        onClick={onLogStudyHours}
        className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-2xs hover:border-teal-300 hover:bg-teal-50/30 transition-colors cursor-pointer"
        aria-label={`Focus time this month: ${durationLabel}. Click to start Pomodoro focus session.`}
      >
        <div className="flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-full bg-teal-50 border-2 border-teal-200 text-teal-800">
          <Clock className="h-5 w-5 mb-0.5" aria-hidden="true" />
          <span className="text-xs font-bold tabular-nums">{durationLabel}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Focus Hours</p>
          <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
            {durationLabel} logged
          </p>
          <span className="mt-1.5 inline-flex items-center rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-900">
            Start Focus
          </span>
        </div>
      </button>
    </div>
  );
}