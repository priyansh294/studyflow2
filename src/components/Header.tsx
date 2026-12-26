import {
  Cloud,
  Download,
  HardDrive,
  Plus,
  RotateCcw,
  Sprout,
  Trash2,
  User,
} from 'lucide-react';

interface HeaderProps {
  mode: 'local' | 'supabase';
  userEmail: string | null;
  onAddHabit: () => void;
  onOpenExport: () => void;
  onOpenAuth: () => void;
  onResetDemo?: () => void;
  onClearDemo?: () => void;
}

export function Header({
  mode,
  userEmail,
  onAddHabit,
  onOpenExport,
  onOpenAuth,
  onResetDemo,
  onClearDemo,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base sm:text-lg font-bold tracking-tight text-slate-900 font-display">
                StudyFlow 2.0
              </h1>
              <span
                className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  mode === 'supabase'
                    ? 'border-teal-200 bg-teal-50 text-teal-800'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {mode === 'supabase' ? (
                  <>
                    <Cloud className="h-3 w-3" aria-hidden="true" /> Synced
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3 w-3" aria-hidden="true" /> Local Demo
                  </>
                )}
              </span>
            </div>
            <p className="hidden sm:block text-xs text-slate-600 truncate">
              Monthly Tracker Dashboard
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'local' && onResetDemo && onClearDemo && (
            <div className="hidden lg:flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={onResetDemo}
                title="Restore sample month data"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset demo
              </button>
              <button
                type="button"
                onClick={onClearDemo}
                title="Clear data to test empty state & template"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Blank
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            aria-label="Export month as CSV"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            aria-label={userEmail ? `Account settings for ${userEmail}` : 'Account and Supabase sync'}
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline max-w-[140px] truncate">
              {userEmail ? userEmail : 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={onAddHabit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Add Habit</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>
    </header>
  );
}
