import { useEffect, useState } from 'react';
import { Download, Lock, X } from 'lucide-react';
import type { DailyCheckin, HabitMonthStats, MonthDay, StudySession } from '../types/tracker';
import { buildMonthCsv, downloadCsvFile } from '../lib/csv';

interface ExportCsvModalProps {
  open: boolean;
  monthLabel: string;
  monthStart: string;
  days: MonthDay[];
  habitStats: HabitMonthStats[];
  completedSet: Set<string>;
  studySessions: StudySession[];
  checkins: DailyCheckin[];
  onClose: () => void;
}

/** FR-17: Export a month as CSV with explicit privacy choice for mood & sleep. */
export function ExportCsvModal({
  open,
  monthLabel,
  monthStart,
  days,
  habitStats,
  completedSet,
  studySessions,
  checkins,
  onClose,
}: ExportCsvModalProps) {
  const [includePrivate, setIncludePrivate] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownload = () => {
    const csv = buildMonthCsv({
      monthLabel,
      days,
      habitStats,
      completedSet,
      studySessions,
      checkins,
      includePrivateCheckins: includePrivate,
    });
    const slug = monthStart.slice(0, 7);
    downloadCsvFile(csv, `studyflow-tracker-${slug}.csv`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="export-modal-title" className="text-base font-bold text-slate-900 font-display">
            Export {monthLabel} as CSV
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

        <div className="space-y-4 p-5 text-sm">
          <p className="text-slate-600 text-xs leading-relaxed">
            Downloads a spreadsheet-ready UTF-8 CSV containing your {habitStats.length} habit rows, daily ticks, goals, completion percentages, streaks, and Focus Mode study hours.
          </p>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={includePrivate}
              onChange={(e) => setIncludePrivate(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span className="text-xs text-slate-700">
              <strong className="inline-flex items-center gap-1 text-slate-900">
                <Lock className="h-3 w-3" aria-hidden="true" /> Include private mood &amp; sleep rows
              </strong>
              <br />
              Off by default to keep private entries out of shared files.
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
