import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { BarChart3, CheckCircle2, Grid3X3, ListTodo, RefreshCw, Timer } from 'lucide-react';
import type { Habit, HabitFrequency, MobileTab } from './types/tracker';
import { computeMonthDashboard } from './lib/calculations';
import { formatMonthLabel, getLocalToday, parseLocalDate } from './lib/dates';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { createLocalRepository } from './data/localRepository';
import { createSupabaseRepository } from './data/supabaseRepository';
import { useTracker } from './hooks/useTracker';
import { Header } from './components/Header';
import { MonthSelector } from './components/MonthSelector';
import { SummaryRings } from './components/SummaryRings';
import { TopHabitsCard } from './components/TopHabitsCard';
import { PlantCard } from './components/PlantCard';
import { HabitGrid } from './components/HabitGrid';
import { TodayView } from './components/TodayView';
import { TasksAndReflections } from './components/TasksAndReflections';
import { EmptyState } from './components/EmptyState';
import { ToastStack } from './components/Toast';

// Task 8: Lazy-load heavy charts and modals to reduce initial JS bundle
const DailyBarChart = lazy(() =>
  import('./components/DailyBarChart').then((m) => ({ default: m.DailyBarChart })),
);
const MoodSleepSection = lazy(() =>
  import('./components/MoodSleepSection').then((m) => ({ default: m.MoodSleepSection })),
);
const HabitModal = lazy(() =>
  import('./components/HabitModal').then((m) => ({ default: m.HabitModal })),
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal })),
);
const ExportCsvModal = lazy(() =>
  import('./components/ExportCsvModal').then((m) => ({ default: m.ExportCsvModal })),
);
const StudyHoursModal = lazy(() =>
  import('./components/StudyHoursModal').then((m) => ({ default: m.StudyHoursModal })),
);
const PomodoroModal = lazy(() =>
  import('./components/PomodoroModal').then((m) => ({ default: m.PomodoroModal })),
);

function ResetPasswordModal({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabase) return;
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    const { error: updateErr } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (updateErr) {
      setError(updateErr.message);
      return;
    }
    onDone();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-password-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4"
      >
        <h2 id="reset-password-title" className="text-lg font-bold text-slate-900">
          Set new password
        </h2>
        <p className="text-xs text-slate-600">
          Enter a new password (at least 8 characters) for your StudyFlow account.
        </p>
        <input
          type="password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
        />
        <input
          type="password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Confirm new password"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
        />
        {error && <p className="text-xs text-rose-600">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-teal-700 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Updating...' : 'Update password'}
        </button>
      </form>
    </div>
  );
}

export function App() {
  // Task 6: Keep "today" fresh across midnight when the tab stays open
  const [today, setToday] = useState(() => getLocalToday());
  const todayDate = useMemo(() => parseLocalDate(today), [today]);

  const [year, setYear] = useState(todayDate.getFullYear());
  const [monthIndex, setMonthIndex] = useState(todayDate.getMonth());
  const [mobileTab, setMobileTab] = useState<MobileTab>('today');
  const [user, setUser] = useState<User | null>(null);
  // Task 5: Wait for initial session check before mounting local/demo mode
  const [authLoading, setAuthLoading] = useState(Boolean(isSupabaseConfigured && supabase));
  // Task 3: Track PASSWORD_RECOVERY auth event
  const [isRecoveringPassword, setIsRecoveringPassword] = useState(false);

  // Modals
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [studyModalDate, setStudyModalDate] = useState<string | null>(null);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);

  // Schedule midnight rollover + tab visibility refresh for "today"
  useEffect(() => {
    let timeoutId: number;

    const scheduleNextMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1,
      );
      const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());

      timeoutId = window.setTimeout(() => {
        const nextToday = getLocalToday();
        setToday(nextToday);
        scheduleNextMidnight();
      }, msUntilMidnight);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const current = getLocalToday();
        setToday((prev) => (prev === current ? prev : current));
      }
    };

    scheduleNextMidnight();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Track Supabase Auth session when configured
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveringPassword(true);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const repository = useMemo(() => {
    if (isSupabaseConfigured && supabase && user) {
      return createSupabaseRepository(supabase, user.id);
    }
    return createLocalRepository();
  }, [user]);

  const tracker = useTracker(repository, year, monthIndex, today);

  const dashboard = useMemo(
    () =>
      computeMonthDashboard({
        year,
        monthIndex,
        today,
        habits: tracker.data.habits,
        logs: tracker.data.logs,
        studySessions: tracker.data.studySessions,
        serverStreaks: tracker.serverStreaks,
      }),
    [year, monthIndex, today, tracker.data.habits, tracker.data.logs, tracker.data.studySessions, tracker.serverStreaks],
  );

  const monthLabel = useMemo(() => formatMonthLabel(year, monthIndex), [year, monthIndex]);
  const isCurrentMonth =
    year === todayDate.getFullYear() && monthIndex === todayDate.getMonth();

  const archivedOtherHabits = useMemo(() => {
    const visibleIds = new Set(dashboard.visibleHabits.map((h) => h.id));
    return tracker.data.habits.filter((h) => Boolean(h.archived_at) && !visibleIds.has(h.id));
  }, [tracker.data.habits, dashboard.visibleHabits]);

  const todayCheckin = useMemo(
    () => tracker.data.checkins.find((c) => c.checkin_date === today),
    [tracker.data.checkins, today],
  );

  const todayStudyHours = useMemo(() => {
    const found = tracker.data.studySessions.find((s) => s.study_date === today);
    return found ? found.hours : 0;
  }, [tracker.data.studySessions, today]);

  const currentReflection = useMemo(
    () => tracker.data.reflections.find((r) => r.month_start === dashboard.monthStart),
    [tracker.data.reflections, dashboard.monthStart],
  );

  const openAddHabit = () => {
    setEditingHabit(null);
    setHabitModalOpen(true);
  };

  const openEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setHabitModalOpen(true);
  };

  const handleSaveHabit = async (payload: {
    id?: string;
    name: string;
    frequency: HabitFrequency;
    goal_target: number | null;
  }) => {
    if (payload.id) {
      await tracker.updateHabit({
        id: payload.id,
        name: payload.name,
        frequency: payload.frequency,
        goal_target: payload.goal_target,
      });
    } else {
      await tracker.createHabit({
        name: payload.name,
        frequency: payload.frequency,
        goal_target: payload.goal_target,
      });
    }
  };

  const handleQuickMood = async (mood: number) => {
    const nextMood = todayCheckin?.mood === mood ? null : mood;
    await tracker.saveCheckin(today, nextMood, todayCheckin?.sleep_hours ?? null);
  };

  // Task 5: Show loading spinner while Supabase session is being checked
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3 text-slate-600 text-sm">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  const hasVisibleHabits = dashboard.visibleHabits.length > 0;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <a href="#main-content" className="skip-link">
        Skip to tracker content
      </a>

      <Header
        mode={repository.mode}
        userEmail={user?.email ?? null}
        onAddHabit={openAddHabit}
        onOpenExport={() => setExportModalOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onResetDemo={repository.mode === 'local' ? () => void tracker.resetDemoData() : undefined}
        onClearDemo={repository.mode === 'local' ? () => void tracker.clearAllDemoData() : undefined}
      />

      {/* Sign-in prompt strip when Supabase is configured but user is signed out */}
      {isSupabaseConfigured && !user && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-950">
          Previewing in Local Demo Mode.{' '}
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="font-bold underline underline-offset-2 hover:text-amber-900 cursor-pointer"
          >
            Sign in with Supabase
          </button>{' '}
          to sync your private data across devices.
        </div>
      )}

      <main
        id="main-content"
        className="mx-auto max-w-[1440px] px-4 pt-4 pb-24 sm:px-6 md:pb-12 space-y-6"
      >
        {/* Top error banner if loading failed */}
        {tracker.loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <span>{tracker.loadError}</span>
            <button
              type="button"
              onClick={() => void tracker.refresh()}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
            </button>
          </div>
        )}

        {/* Section 1: Month Selector & Summary Rings */}
        <section
          aria-label="Month selector and completion summary"
          className={`${mobileTab === 'today' ? 'hidden md:block' : 'block'} space-y-4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <MonthSelector
              year={year}
              monthIndex={monthIndex}
              isCurrentMonth={isCurrentMonth}
              onChange={(y, m) => {
                setYear(y);
                setMonthIndex(m);
              }}
              onJumpToday={() => {
                setYear(todayDate.getFullYear());
                setMonthIndex(todayDate.getMonth());
              }}
            />

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPomodoroOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer"
              >
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                Pomodoro
              </button>

              <p className="text-xs font-medium text-slate-600 hidden sm:block">
                {hasVisibleHabits
                  ? `${dashboard.visibleHabits.length} habits tracked · Monday-start weeks`
                  : 'No habits yet for this month'}
              </p>
            </div>
          </div>

          <div className={mobileTab === 'insights' ? 'block' : 'hidden md:block'}>
            <SummaryRings
              dailyMetric={dashboard.dailyMetric}
              dailyRingDate={dashboard.dailyRingDate}
              weeklyMetric={dashboard.weeklyMetric}
              weeklyRingLabel={dashboard.weeklyRingLabel}
              monthlyMetric={dashboard.monthlyMetric}
              totalStudyHours={dashboard.totalStudyHours}
              today={today}
              onLogStudyHours={() => setStudyModalDate(today)}
            />
          </div>
        </section>

        {tracker.loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-busy="true" aria-label="Loading tracker">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-44 rounded-2xl border border-slate-100 bg-slate-50 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Mobile Default Tab: Today list (SRS Section 5) */}
            <div className={mobileTab === 'today' ? 'block md:hidden' : 'hidden'}>
              {hasVisibleHabits ? (
                <TodayView
                  today={today}
                  habitStats={dashboard.habitStats}
                  completedSet={dashboard.completedSet}
                  dailyMetric={dashboard.dailyMetric}
                  todayCheckin={todayCheckin}
                  todayStudyHours={todayStudyHours}
                  onToggleTick={(habitId, date) => void tracker.toggleHabitLog(habitId, date)}
                  onAddHabit={openAddHabit}
                  onQuickMood={(m) => void handleQuickMood(m)}
                  onEditStudyToday={() => setStudyModalDate(today)}
                />
              ) : (
                <EmptyState
                  onAddHabit={openAddHabit}
                  onApplyTemplate={() => void tracker.applyStudyTemplate()}
                  onRestoreDemo={repository.mode === 'local' ? () => void tracker.resetDemoData() : undefined}
                />
              )}
            </div>

            {/* Section 2 (Desktop & Mobile Insights tab): Daily Chart + Top 4 Habits + Plant */}
            <div className={mobileTab === 'insights' ? 'block' : 'hidden md:block'}>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-6 xl:col-span-6">
                  <Suspense fallback={<div className="h-64 rounded-2xl border border-slate-100 bg-slate-50 animate-pulse" />}>
                    <DailyBarChart series={dashboard.dailySeries} weeks={dashboard.weeks} />
                  </Suspense>
                </div>
                <div className="lg:col-span-3 xl:col-span-3">
                  <TopHabitsCard topHabits={dashboard.topHabits} />
                </div>
                <div className="lg:col-span-3 xl:col-span-3">
                  <PlantCard stage={dashboard.plantStage} percent={dashboard.monthlyMetric.percent} />
                </div>
              </div>
            </div>

            {/* Section 3 (Desktop & Mobile Grid tab): Habit Grid w/ Progress & Study Hours */}
            <div className={mobileTab === 'grid' ? 'block' : 'hidden md:block'}>
              {hasVisibleHabits ? (
                <HabitGrid
                  days={dashboard.days}
                  weeks={dashboard.weeks}
                  habitStats={dashboard.habitStats}
                  completedSet={dashboard.completedSet}
                  dailySeries={dashboard.dailySeries}
                  totalStudyHours={dashboard.totalStudyHours}
                  archivedOtherHabits={archivedOtherHabits}
                  onToggleTick={(habitId, date) => void tracker.toggleHabitLog(habitId, date)}
                  onEditHabit={openEditHabit}
                  onReorderHabits={(ids) => void tracker.reorderHabits(ids)}
                  onSetArchived={(h, arch) => void tracker.setHabitArchived(h, arch)}
                  onAddHabit={openAddHabit}
                  onEditStudyDate={(d) => setStudyModalDate(d)}
                />
              ) : (
                <EmptyState
                  onAddHabit={openAddHabit}
                  onApplyTemplate={() => void tracker.applyStudyTemplate()}
                  onRestoreDemo={repository.mode === 'local' ? () => void tracker.resetDemoData() : undefined}
                />
              )}
            </div>

            {/* Section 4 (Desktop & Mobile Insights tab): Mood & Sleep */}
            <div className={mobileTab === 'insights' ? 'block' : 'hidden md:block'}>
              <Suspense fallback={<div className="h-64 rounded-2xl border border-slate-100 bg-slate-50 animate-pulse" />}>
                <MoodSleepSection
                  days={dashboard.days}
                  checkins={tracker.data.checkins}
                  monthStart={dashboard.monthStart}
                  monthEnd={dashboard.monthEnd}
                  today={today}
                  onSaveCheckin={tracker.saveCheckin}
                  onDeleteCheckin={tracker.deleteCheckin}
                />
              </Suspense>
            </div>

            {/* Section 5 (Desktop & Mobile Tasks tab): Weekly/Monthly Tasks & Reflections */}
            <div className={mobileTab === 'tasks' ? 'block' : 'hidden md:block'}>
              <TasksAndReflections
                weeks={dashboard.weeks}
                monthStart={dashboard.monthStart}
                monthLabel={monthLabel}
                today={today}
                tasks={tracker.data.tasks}
                reflection={currentReflection}
                onCreateTask={tracker.createTask}
                onToggleTask={tracker.toggleTask}
                onDeleteTask={tracker.deleteTask}
                onSaveReflection={tracker.saveReflection}
              />
            </div>
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (360px+ thumb-friendly tabs) */}
      <nav
        aria-label="Mobile view switcher"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-4">
          {[
            { id: 'today' as const, label: 'Today', Icon: CheckCircle2 },
            { id: 'grid' as const, label: 'Grid', Icon: Grid3X3 },
            { id: 'insights' as const, label: 'Insights', Icon: BarChart3 },
            { id: 'tasks' as const, label: 'Tasks', Icon: ListTodo },
          ].map(({ id, label, Icon }) => {
            const active = mobileTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMobileTab(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-teal-800 bg-teal-50/70' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : ''}`} aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Lazy-loaded Modals */}
      <Suspense fallback={null}>
        {habitModalOpen && (
          <HabitModal
            open={habitModalOpen}
            habit={editingHabit}
            onClose={() => setHabitModalOpen(false)}
            onSave={handleSaveHabit}
            onArchiveToggle={tracker.setHabitArchived}
            onDelete={tracker.deleteHabit}
          />
        )}

        {authModalOpen && (
          <AuthModal
            open={authModalOpen}
            user={user}
            onClose={() => setAuthModalOpen(false)}
          />
        )}

        {exportModalOpen && (
          <ExportCsvModal
            open={exportModalOpen}
            monthLabel={monthLabel}
            monthStart={dashboard.monthStart}
            days={dashboard.days}
            habitStats={dashboard.habitStats}
            completedSet={dashboard.completedSet}
            studySessions={tracker.data.studySessions}
            checkins={tracker.data.checkins}
            onClose={() => setExportModalOpen(false)}
          />
        )}

        {studyModalDate !== null && (
          <StudyHoursModal
            open={studyModalDate !== null}
            initialDate={studyModalDate ?? today}
            days={dashboard.days}
            studySessions={tracker.data.studySessions}
            onClose={() => setStudyModalDate(null)}
            onSave={tracker.saveStudyHours}
          />
        )}

        {pomodoroOpen && (
          <PomodoroModal
            isOpen={pomodoroOpen}
            today={today}
            currentTodayHours={Number(todayStudyHours)}
            onClose={() => setPomodoroOpen(false)}
            onCompleteFocus={(date, totalHours) =>
              tracker.saveStudyHours(date, totalHours, 'focus_mode')
            }
          />
        )}
      </Suspense>

      {isRecoveringPassword && (
        <ResetPasswordModal
          onDone={() => {
            setIsRecoveringPassword(false);
            tracker.pushToast('success', 'Password updated successfully.');
          }}
        />
      )}

      <ToastStack toasts={tracker.toasts} onDismiss={tracker.dismissToast} />
    </div>
  );
}

export default App;