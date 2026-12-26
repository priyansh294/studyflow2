import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, CheckSquare, Lock, Plus, Save, Trash2 } from 'lucide-react';
import type { MonthWeekGroup, PeriodTask, Reflection } from '../types/tracker';
import { formatShortDate, getIsoWeekStart } from '../lib/dates';

interface TasksAndReflectionsProps {
  weeks: MonthWeekGroup[];
  monthStart: string;
  monthLabel: string;
  today: string;
  tasks: PeriodTask[];
  reflection: Reflection | undefined;
  onCreateTask: (title: string, periodType: 'weekly' | 'monthly', periodStart: string) => Promise<void>;
  onToggleTask: (task: PeriodTask) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onSaveReflection: (note: string) => Promise<Reflection>;
}

interface TaskColumnProps {
  title: string;
  subtitle?: React.ReactNode;
  tasks: PeriodTask[];
  placeholder: string;
  onAdd: (title: string) => Promise<void>;
  onToggle: (task: PeriodTask) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function TaskColumn({ title, subtitle, tasks, placeholder, onAdd, onToggle, onDelete }: TaskColumnProps) {
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const doneCount = tasks.filter((t) => t.is_done).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await onAdd(trimmed);
      setInput('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 font-display flex items-center gap-1.5">
            <CheckSquare className="h-4 w-4 text-teal-700" aria-hidden="true" />
            {title}
          </h3>
          {subtitle && <div className="mt-1">{subtitle}</div>}
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
          {doneCount}/{tasks.length}
        </span>
      </div>

      <form onSubmit={handleAdd} className="flex gap-2 mb-3">
        <label htmlFor={`add-task-${title}`} className="sr-only">
          Add task to {title}
        </label>
        <input
          id={`add-task-${title}`}
          type="text"
          maxLength={200}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
        />
        <button
          type="submit"
          disabled={submitting || !input.trim()}
          aria-label={`Add task to ${title}`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      {tasks.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
          No tasks yet for this period.
        </div>
      ) : (
        <ul className="space-y-2 flex-1">
          {tasks.map((task) => (
            <li
              key={task.id}
              className={`flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm transition-colors ${
                task.is_done ? 'border-teal-200 bg-teal-50/60' : 'border-slate-200 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => void onToggle(task)}
                aria-pressed={task.is_done}
                className="flex flex-1 items-start gap-2.5 text-left min-w-0 cursor-pointer"
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    task.is_done
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {task.is_done && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                <span
                  className={`break-words ${
                    task.is_done ? 'text-slate-500 line-through' : 'text-slate-900 font-medium'
                  }`}
                >
                  {task.title}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void onDelete(task.id)}
                aria-label={`Delete task ${task.title}`}
                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** FR-09 (weekly/monthly checklists) & FR-12 (monthly reflection notes). */
export function TasksAndReflections({
  weeks,
  monthStart,
  monthLabel,
  today,
  tasks,
  reflection,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onSaveReflection,
}: TasksAndReflectionsProps) {
  const defaultWeekStart = useMemo(() => {
    const current = getIsoWeekStart(today);
    return weeks.find((w) => w.isoWeekStart === current)?.isoWeekStart ?? weeks[0]?.isoWeekStart ?? current;
  }, [weeks, today]);

  const [selectedWeekStart, setSelectedWeekStart] = useState(defaultWeekStart);
  const [note, setNote] = useState(reflection?.note ?? '');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedWeekStart(defaultWeekStart);
  }, [defaultWeekStart]);

  useEffect(() => {
    setNote(reflection?.note ?? '');
    setSaveState('idle');
  }, [reflection?.id, reflection?.month_start, monthStart]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  const persistNote = async (text: string) => {
    setSaveState('saving');
    try {
      await onSaveReflection(text);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const handleNoteChange = (val: string) => {
    setNote(val);
    setSaveState('idle');
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      void persistNote(val);
    }, 800);
  };

  const weeklyTasks = useMemo(
    () => tasks.filter((t) => t.period_type === 'weekly' && t.period_start === selectedWeekStart),
    [tasks, selectedWeekStart],
  );
  const monthlyTasks = useMemo(
    () => tasks.filter((t) => t.period_type === 'monthly' && t.period_start === monthStart),
    [tasks, monthStart],
  );

  return (
    <section aria-label="Weekly tasks, monthly tasks, and reflections">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <TaskColumn
          title="Weekly Tasks"
          subtitle={
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
              <span>Week:</span>
              <select
                value={selectedWeekStart}
                onChange={(e) => setSelectedWeekStart(e.target.value)}
                aria-label="Select week for weekly tasks"
                className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-800 cursor-pointer"
              >
                {weeks.map((w) => (
                  <option key={w.isoWeekStart} value={w.isoWeekStart}>
                    {w.label} · {formatShortDate(w.days[0].date)}
                  </option>
                ))}
              </select>
            </label>
          }
          tasks={weeklyTasks}
          placeholder="Add a weekly goal…"
          onAdd={(title) => onCreateTask(title, 'weekly', selectedWeekStart)}
          onToggle={onToggleTask}
          onDelete={onDeleteTask}
        />

        <TaskColumn
          title="Monthly Tasks"
          subtitle={<p className="text-[11px] text-slate-600">{monthLabel}</p>}
          tasks={monthlyTasks}
          placeholder="Add a monthly milestone…"
          onAdd={(title) => onCreateTask(title, 'monthly', monthStart)}
          onToggle={onToggleTask}
          onDelete={onDeleteTask}
        />

        {/* FR-12: Monthly Reflection Notes */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-display flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Monthly Reflection
              </h3>
              <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-600">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Private notes for {monthLabel}
              </p>
            </div>
            <span
              className={`text-[11px] font-semibold ${
                saveState === 'saved'
                  ? 'text-teal-800'
                  : saveState === 'error'
                    ? 'text-rose-700'
                    : 'text-slate-500'
              }`}
              aria-live="polite"
            >
              {saveState === 'saving'
                ? 'Saving…'
                : saveState === 'saved'
                  ? 'Saved'
                  : saveState === 'error'
                    ? 'Save failed'
                    : 'Auto-saves'}
            </span>
          </div>

          <label htmlFor="monthly-reflection-note" className="sr-only">
            Monthly reflection notes
          </label>
          <textarea
            id="monthly-reflection-note"
            value={note}
            onChange={(e) => handleNoteChange(e.target.value)}
            rows={7}
            placeholder="What helped you stay consistent this month? What tripped you up, and what one change will make next month easier?"
            className="flex-1 w-full resize-y rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          />

          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 tabular-nums">{note.length} chars</span>
            <button
              type="button"
              onClick={() => {
                if (debounceRef.current) window.clearTimeout(debounceRef.current);
                void persistNote(note);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Save note
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
