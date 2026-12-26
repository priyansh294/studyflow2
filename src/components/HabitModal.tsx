import { useEffect, useState } from 'react';
import { Archive, ArchiveRestore, Trash2, X } from 'lucide-react';
import type { Habit, HabitFrequency } from '../types/tracker';

interface HabitModalProps {
  open: boolean;
  habit: Habit | null;
  onClose: () => void;
  onSave: (payload: { id?: string; name: string; frequency: HabitFrequency; goal_target: number | null }) => Promise<void>;
  onArchiveToggle?: (habit: Habit, archive: boolean) => Promise<void>;
  onDelete?: (habit: Habit) => Promise<void>;
}

export function HabitModal({
  open,
  habit,
  onClose,
  onSave,
  onArchiveToggle,
  onDelete,
}: HabitModalProps) {
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [goalInput, setGoalInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      setName(habit?.name ?? '');
      setFrequency(habit?.frequency ?? 'daily');
      setGoalInput(habit?.goal_target ? String(habit.goal_target) : '');
      setError(null);
      setConfirmDelete(false);
    }
  }, [open, habit]);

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
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a habit name.');
      return;
    }
    const parsedGoal = goalInput.trim() === '' ? null : Number(goalInput);
    if (parsedGoal !== null && (!Number.isInteger(parsedGoal) || parsedGoal < 1 || parsedGoal > 31)) {
      setError('Custom goal must be a whole number between 1 and 31.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: habit?.id,
        name: trimmed,
        frequency,
        goal_target: parsedGoal,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save habit.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="habit-modal-title" className="text-base font-bold text-slate-900 font-display">
            {habit ? 'Edit Habit' : 'Add New Habit'}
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
            <label htmlFor="habit-name-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Habit Name
            </label>
            <input
              id="habit-name-input"
              type="text"
              autoFocus
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Deep Study Block (90m)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Frequency</span>
            <div className="grid grid-cols-3 gap-2">
              {(['daily', 'weekly', 'monthly'] as const).map((freq) => {
                const selected = frequency === freq;
                return (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setFrequency(freq)}
                    aria-pressed={selected}
                    className={`rounded-xl border py-2.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      selected
                        ? 'border-teal-700 bg-teal-50 text-teal-900 ring-1 ring-teal-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {freq}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="habit-goal-input" className="block text-xs font-semibold text-slate-700 mb-1">
              Custom Goal (optional)
            </label>
            <input
              id="habit-goal-input"
              type="number"
              min={1}
              max={31}
              step={1}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder={
                frequency === 'daily'
                  ? 'Default: every active day in month'
                  : frequency === 'weekly'
                    ? 'Default: 1 per week'
                    : 'Default: 1 per month'
              }
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              {frequency === 'daily'
                ? 'Target days per month (leave blank for every day).'
                : frequency === 'weekly'
                  ? 'Times per week (e.g. 2 for twice a week).'
                  : 'Times per month.'}
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            {habit ? (
              <div className="flex items-center gap-1.5">
                {onArchiveToggle && (
                  <button
                    type="button"
                    onClick={async () => {
                      setSaving(true);
                      await onArchiveToggle(habit, !habit.archived_at);
                      setSaving(false);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {habit.archived_at ? (
                      <>
                        <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" /> Restore
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" /> Archive
                      </>
                    )}
                  </button>
                )}

                {onDelete && !confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete habit"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}

                {onDelete && confirmDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      setSaving(true);
                      await onDelete(habit);
                      setSaving(false);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-2.5 py-2 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
                  >
                    Confirm delete
                  </button>
                )}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving…' : habit ? 'Save changes' : 'Create habit'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
