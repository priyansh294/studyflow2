import { useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { BarChart3, CheckCircle2, Grid3X3, ListTodo, RefreshCw } from 'lucide-react';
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
import { DailyBarChart } from './components/DailyBarChart';
import { TopHabitsCard } from './components/TopHabitsCard';
import { PlantCard } from './components/PlantCard';
import { HabitGrid } from './components/HabitGrid';
import { TodayView } from './components/TodayView';
import { MoodSleepSection } from './components/MoodSleepSection';
import { TasksAndReflections } from './components/TasksAndReflections';
import { EmptyState } from './components/EmptyState';
import { HabitModal } from './components/HabitModal';
import { AuthModal } from './components/AuthModal';
import { ExportCsvModal } from './components/ExportCsvModal';
import { StudyHoursModal } from './components/StudyHoursModal';
import { ToastStack } from './components/Toast';

export function App() {
  const today = useMemo(() => getLocalToday(), []);
  const initialDate = useMemo(() => parseLocalDate(today), [today]);

  const [year, setYear] = useState(initialDate.getFullYear());
  const [monthIndex, setMonthIndex] = useState(initialDate.getMonth());
  const [mobileTab, setMobileTab] = useState<MobileTab>('today');
  const [user, setUser] = useState<User | null>(null);

  // Modals
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [studyModalDate, setStudyModalDate] = useState<string | null>(null);

  // Track Supabase Auth session when configured
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setUser(data.session?.user ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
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

  const tracker = useTracker(repository, year, monthIndex);

  const dashboard = useMemo(
    () =>
      computeMonthDashboard({
        year,
        monthIndex,
        today,
        habits: tracker.data.habits,
        logs: tracker.data.logs,
        studySessions: tracker.data.studySessions,
      }),
    [year, monthIndex, today, tracker.data.habits, tracker.data.logs, tracker.data.studySessions],
  );

  const monthLabel = useMemo(() => formatMonthLabel(year, monthIndex), [year, monthIndex]);
  const isCurrentMonth =
    year === initialDate.getFullYear() && monthIndex === initialDate.getMonth();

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
                setYear(initialDate.getFullYear());
                setMonthIndex(initialDate.getMonth());
              }}
            />

            <p className="text-xs font-medium text-slate-600 hidden sm:block">
              {hasVisibleHabits
                ? `${dashboard.visibleHabits.length} habits tracked · Monday-start weeks`
                : 'No habits yet for this month'}
            </p>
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
                  <DailyBarChart series={dashboard.dailySeries} weeks={dashboard.weeks} />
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
              <MoodSleepSection
                days={dashboard.days}
                checkins={tracker.data.checkins}
                monthStart={dashboard.monthStart}
                monthEnd={dashboard.monthEnd}
                today={today}
                onSaveCheckin={tracker.saveCheckin}
                onDeleteCheckin={tracker.deleteCheckin}
              />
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

      {/* Modals */}
      <HabitModal
        open={habitModalOpen}
        habit={editingHabit}
        onClose={() => setHabitModalOpen(false)}
        onSave={handleSaveHabit}
        onArchiveToggle={tracker.setHabitArchived}
        onDelete={tracker.deleteHabit}
      />

      <AuthModal
        open={authModalOpen}
        user={user}
        onClose={() => setAuthModalOpen(false)}
      />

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

      <StudyHoursModal
        open={studyModalDate !== null}
        initialDate={studyModalDate ?? today}
        days={dashboard.days}
        studySessions={tracker.data.studySessions}
        onClose={() => setStudyModalDate(null)}
        onSave={tracker.saveStudyHours}
      />

      <ToastStack toasts={tracker.toasts} onDismiss={tracker.dismissToast} />
    </div>
  );
}

export default App;
