import { Plus, Sparkles, Sprout } from 'lucide-react';
import { STUDY_HABIT_TEMPLATE } from '../lib/templates';

interface EmptyStateProps {
  onAddHabit: () => void;
  onApplyTemplate: () => void;
  onRestoreDemo?: () => void;
}

/** SRS Section 4 & FR-16: Show a prompt to add a habit instead of 0%, with Study Habit Template. */
export function EmptyState({ onAddHabit, onApplyTemplate, onRestoreDemo }: EmptyStateProps) {
  return (
    <section
      aria-label="Get started with habits"
      className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/40 px-6 py-10 text-center"
    >
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
        <Sprout className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-bold text-slate-900 font-display">
        Plant your first study habit
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        There&apos;s nothing to score yet. Add a daily, weekly, or monthly habit — or start in one tap with our curated student template.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onApplyTemplate}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 transition-colors cursor-pointer"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Start from Study Template ({STUDY_HABIT_TEMPLATE.length} habits)
        </button>
        <button
          type="button"
          onClick={onAddHabit}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Custom Habit
        </button>
      </div>

      {onRestoreDemo && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onRestoreDemo}
            className="text-xs font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950 cursor-pointer"
          >
            Load sample month data instead
          </button>
        </div>
      )}

      <div className="mx-auto mt-6 max-w-xl rounded-xl border border-teal-200/80 bg-white/90 p-3.5 text-left">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-800 mb-2">
          Included in the Study Habit Template
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
          {STUDY_HABIT_TEMPLATE.map((item) => (
            <li key={item.name} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2.5 py-1.5">
              <span className="truncate font-medium">{item.name}</span>
              <span className="shrink-0 rounded bg-teal-100 px-1.5 py-0.5 text-[11px] font-semibold capitalize text-teal-800">
                {item.frequency}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
