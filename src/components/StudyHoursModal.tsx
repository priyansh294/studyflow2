import { useEffect, useState } from 'react';
import { Clock, X } from 'lucide-react';
import type { MonthDay, StudySession } from '../types/tracker';
import { formatShortDate } from '../lib/dates';

interface StudyHoursModalProps {
  open: boolean;
  initialDate: string;
  days: MonthDay[];
  studySessions: StudySession[];
  onClose: () => void;
  onSave: (date: string, hours: number, source: StudySession['source']) => Promise<void>;
}

/** FR-15: Edit or sync daily Focus Mode / Progress study hours appearing beside habits. */
export function StudyHoursModal({
  open,
  initialDate,
  days,
  studySessions,
  onClose,
  onSave,
}: StudyHoursModalProps) {
  const nonFuture = days.filter((d) => !d.isFuture);
  const [date, setDate] = useState(initialDate);
  const [hoursInput, setHoursInput] = useState('');
  const [source, setSource] = useState<StudySession['source']>('focus_mode');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      const target = nonFuture.some((d) => d.date === initialDate)
        ? initialDate
        : nonFuture[nonFuture.length - 1]?.date ?? initialDate;
      setDate(target);
    }
  }, [open, initialDate]);

  useEffect(() => {
    const existing = studySessions.find((s) => s.study_date === date);
    setHoursInput(existing ? String(existing.hours) : '');
    setSource(existing?.source ?? 'focus_mode');
  }, [date, studySessions, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(hoursInput);
    if (Number.isNaN(val) || val < 0 || val > 24) return;
    setSaving(true);
    try {
      await onSave(date, val, source);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-hours-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="study-hours-modal-title" className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
            <Clock className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Focus Study Hours
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label htmlFor="study-date-select" className="block text-xs font-semibold text-slate-700 mb-1">
              Date
            </label>
            <select
              id="study-date-select"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {[...nonFuture].reverse().map((d) => (
                <option key={d.date} value={d.date}>
                  {formatShortDate(d.date)}{d.isToday ? ' (Today)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="study-hours-val" className="block text-xs font-semibold text-slate-700 mb-1">
              Hours Studied (0–24)
            </label>
            <input
              id="study-hours-val"
              type="number"
              min={0}
              max={24}
              step={0.25}
              required
              autoFocus
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              placeholder="e.g., 3.5"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label htmlFor="study-source-select" className="block text-xs font-semibold text-slate-700 mb-1">
              Source
            </label>
            <select
              id="study-source-select"
              value={source}
              onChange={(e) => setSource(e.target.value as StudySession['source'])}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="focus_mode">Focus Mode</option>
              <option value="progress">Progress Page</option>
              <option value="manual">Manual Entry</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || nonFuture.length === 0}
              className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save hours'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
