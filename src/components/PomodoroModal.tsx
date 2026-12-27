import { useEffect, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';

type Mode = 'focus' | 'short_break' | 'long_break';

interface PomodoroModalProps {
  isOpen: boolean;
  today: string;
  currentTodayHours: number;
  onClose: () => void;
  onCompleteFocus: (date: string, totalHours: number) => Promise<void> | void;
}

const MODE_CONFIG: Record<Mode, { label: string; minutes: number; accent: string }> = {
  focus: { label: 'Focus', minutes: 25, accent: 'text-teal-700 bg-teal-50 border-teal-200' },
  short_break: { label: 'Short Break', minutes: 5, accent: 'text-sky-700 bg-sky-50 border-sky-200' },
  long_break: { label: 'Long Break', minutes: 15, accent: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
};

function formatTime(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PomodoroModal({
  isOpen,
  today,
  currentTodayHours,
  onClose,
  onCompleteFocus,
}: PomodoroModalProps) {
  const [mode, setMode] = useState<Mode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(MODE_CONFIG.focus.minutes * 60);
  const [running, setRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [saving, setSaving] = useState(false);

  const totalDuration = MODE_CONFIG[mode].minutes * 60;
  const progress = ((totalDuration - secondsLeft) / totalDuration) * 100;

  useEffect(() => {
    if (!running) return;

    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);

          if (mode === 'focus') {
            const addedHours = MODE_CONFIG.focus.minutes / 60;
            const nextTotal = Number((currentTodayHours + addedHours).toFixed(2));
            setCompletedSessions((c) => c + 1);
            setSaving(true);
            Promise.resolve(onCompleteFocus(today, nextTotal)).finally(() => {
              setSaving(false);
            });
          }

          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [running, mode, currentTodayHours, today, onCompleteFocus]);

  if (!isOpen) return null;

  const switchMode = (nextMode: Mode) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(MODE_CONFIG[nextMode].minutes * 60);
  };

  const handleReset = () => {
    setRunning(false);
    setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Pomodoro focus timer"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              {mode === 'focus' ? <Timer className="h-4 w-4" /> : <Coffee className="h-4 w-4" />}
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pomodoro Timer</h3>
              <p className="text-[11px] text-slate-500">
                Completed focus sessions log to {today}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close timer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {(['focus', 'short_break', 'long_break'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === m
                  ? MODE_CONFIG[m].accent
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {MODE_CONFIG[m].label}
            </button>
          ))}
        </div>

        {/* Countdown Display */}
        <div className="my-6 flex flex-col items-center">
          <div className="text-6xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatTime(secondsLeft)}
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full transition-all duration-500 ${
                mode === 'focus' ? 'bg-teal-600' : mode === 'short_break' ? 'bg-sky-500' : 'bg-indigo-500'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {saving
              ? 'Syncing focus session...'
              : `${completedSessions} session${completedSessions === 1 ? '' : 's'} completed this run · ${currentTodayHours}h logged today`}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            disabled={secondsLeft === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}