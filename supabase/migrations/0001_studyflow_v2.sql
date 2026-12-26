-- =============================================================================
-- StudyFlow 2.0 SRS: Monthly Tracker Dashboard
-- Migration: 0001_studyflow_v2.sql
--
-- Covers:
--   - habits
--   - habit_logs (unique on habit_id + log_date, ownership FK enforced)
--   - period_tasks (weekly & monthly checklists)
--   - daily_checkins (private mood 1-5 & sleep_hours, unique user_id + checkin_date)
--   - reflections (private monthly reflection notes)
--   - study_sessions (FR-15 integration for Focus Mode & Progress study hours)
--   - Full Row Level Security (RLS) on every table
--   - Security-invoker summary RPC for fast dashboard loading
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. habits
-- -----------------------------------------------------------------------------
create table if not exists public.habits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name        text not null check (char_length(trim(name)) between 1 and 120),
  frequency   text not null check (frequency in ('daily', 'weekly', 'monthly')),
  -- Optional custom goal per period (null = active days for daily, 1/week for weekly, 1/month for monthly)
  goal_target integer check (goal_target is null or goal_target >= 1),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  archived_at timestamptz,
  -- Supports composite foreign key from habit_logs guaranteeing same-owner integrity
  constraint habits_id_user_unique unique (id, user_id)
);

create index if not exists idx_habits_user_sort
  on public.habits (user_id, sort_order, created_at);

alter table public.habits enable row level security;

create policy "habits_select_own"
  on public.habits for select
  to authenticated
  using (auth.uid() = user_id);

create policy "habits_insert_own"
  on public.habits for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "habits_update_own"
  on public.habits for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "habits_delete_own"
  on public.habits for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 2. habit_logs
-- Unique on (habit_id, log_date).
-- Ownership enforced BOTH via composite FK (habit_id, user_id) -> habits(id, user_id)
-- AND via RLS policy checking auth.uid() = user_id + owning habit.
-- -----------------------------------------------------------------------------
create table if not exists public.habit_logs (
  habit_id    uuid not null,
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  log_date    date not null,
  completed   boolean not null default true,
  updated_at  timestamptz not null default now(),
  primary key (habit_id, log_date),
  constraint habit_logs_habit_owner_fk
    foreign key (habit_id, user_id)
    references public.habits (id, user_id)
    on delete cascade
);

create index if not exists idx_habit_logs_user_date
  on public.habit_logs (user_id, log_date);

alter table public.habit_logs enable row level security;

create policy "habit_logs_select_own"
  on public.habit_logs for select
  to authenticated
  using (auth.uid() = user_id);

create policy "habit_logs_insert_own"
  on public.habit_logs for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_logs.habit_id
        and h.user_id = auth.uid()
    )
  );

create policy "habit_logs_update_own"
  on public.habit_logs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.habits h
      where h.id = habit_logs.habit_id
        and h.user_id = auth.uid()
    )
  );

create policy "habit_logs_delete_own"
  on public.habit_logs for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. period_tasks (weekly & monthly checklists — FR-09)
-- -----------------------------------------------------------------------------
create table if not exists public.period_tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade default auth.uid(),
  title        text not null check (char_length(trim(title)) between 1 and 200),
  period_type  text not null check (period_type in ('weekly', 'monthly')),
  period_start date not null,
  is_done      boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists idx_period_tasks_user_period
  on public.period_tasks (user_id, period_type, period_start, sort_order);

alter table public.period_tasks enable row level security;

create policy "period_tasks_select_own"
  on public.period_tasks for select
  to authenticated
  using (auth.uid() = user_id);

create policy "period_tasks_insert_own"
  on public.period_tasks for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "period_tasks_update_own"
  on public.period_tasks for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "period_tasks_delete_own"
  on public.period_tasks for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. daily_checkins (PRIVATE mood & sleep — FR-10, NFR privacy & delete)
-- Never expose through views/RPCs shared with friends or study rooms.
-- -----------------------------------------------------------------------------
create table if not exists public.daily_checkins (
  user_id      uuid not null references auth.users (id) on delete cascade default auth.uid(),
  checkin_date date not null,
  mood         smallint check (mood is null or mood between 1 and 5),
  sleep_hours  numeric(4, 2) check (sleep_hours is null or (sleep_hours >= 0 and sleep_hours <= 24)),
  updated_at   timestamptz not null default now(),
  primary key (user_id, checkin_date)
);

alter table public.daily_checkins enable row level security;

create policy "daily_checkins_select_own"
  on public.daily_checkins for select
  to authenticated
  using (auth.uid() = user_id);

create policy "daily_checkins_insert_own"
  on public.daily_checkins for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "daily_checkins_update_own"
  on public.daily_checkins for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "daily_checkins_delete_own"
  on public.daily_checkins for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. reflections (PRIVATE monthly reflection notes — FR-12)
-- -----------------------------------------------------------------------------
create table if not exists public.reflections (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  month_start date not null,
  note        text not null default '',
  updated_at  timestamptz not null default now(),
  constraint reflections_user_month_unique unique (user_id, month_start)
);

alter table public.reflections enable row level security;

create policy "reflections_select_own"
  on public.reflections for select
  to authenticated
  using (auth.uid() = user_id);

create policy "reflections_insert_own"
  on public.reflections for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "reflections_update_own"
  on public.reflections for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "reflections_delete_own"
  on public.reflections for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 6. study_sessions (FR-15 Focus Mode / Progress daily study hours)
-- -----------------------------------------------------------------------------
create table if not exists public.study_sessions (
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  study_date  date not null,
  hours       numeric(5, 2) not null default 0 check (hours >= 0 and hours <= 24),
  source      text not null default 'focus_mode' check (source in ('focus_mode', 'progress', 'manual')),
  updated_at  timestamptz not null default now(),
  primary key (user_id, study_date)
);

alter table public.study_sessions enable row level security;

create policy "study_sessions_select_own"
  on public.study_sessions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "study_sessions_insert_own"
  on public.study_sessions for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "study_sessions_update_own"
  on public.study_sessions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "study_sessions_delete_own"
  on public.study_sessions for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 7. Automatic updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_habit_logs_updated_at on public.habit_logs;
create trigger trg_habit_logs_updated_at
  before update on public.habit_logs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_daily_checkins_updated_at on public.daily_checkins;
create trigger trg_daily_checkins_updated_at
  before update on public.daily_checkins
  for each row execute function public.set_updated_at();

drop trigger if exists trg_reflections_updated_at on public.reflections;
create trigger trg_reflections_updated_at
  before update on public.reflections
  for each row execute function public.set_updated_at();

drop trigger if exists trg_study_sessions_updated_at on public.study_sessions;
create trigger trg_study_sessions_updated_at
  before update on public.study_sessions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. Security-invoker monthly fetch helper (respects RLS)
-- -----------------------------------------------------------------------------
create or replace function public.get_monthly_tracker_payload(
  p_month_start date,
  p_range_end   date
)
returns jsonb
language sql
stable
security invoker
as $$
  select jsonb_build_object(
    'habits', coalesce((
      select jsonb_agg(h order by h.sort_order, h.created_at)
      from public.habits h
      where h.user_id = auth.uid()
    ), '[]'::jsonb),
    'habit_logs', coalesce((
      select jsonb_agg(l order by l.log_date)
      from public.habit_logs l
      where l.user_id = auth.uid()
        and l.log_date >= (p_month_start - interval '90 days')::date
        and l.log_date <= p_range_end
    ), '[]'::jsonb),
    'period_tasks', coalesce((
      select jsonb_agg(t order by t.sort_order, t.created_at)
      from public.period_tasks t
      where t.user_id = auth.uid()
        and t.period_start >= (p_month_start - interval '7 days')::date
        and t.period_start <= p_range_end
    ), '[]'::jsonb),
    'daily_checkins', coalesce((
      select jsonb_agg(c order by c.checkin_date)
      from public.daily_checkins c
      where c.user_id = auth.uid()
        and c.checkin_date >= p_month_start
        and c.checkin_date <= p_range_end
    ), '[]'::jsonb),
    'reflection', (
      select to_jsonb(r)
      from public.reflections r
      where r.user_id = auth.uid()
        and r.month_start = p_month_start
      limit 1
    ),
    'study_sessions', coalesce((
      select jsonb_agg(s order by s.study_date)
      from public.study_sessions s
      where s.user_id = auth.uid()
        and s.study_date >= p_month_start
        and s.study_date <= p_range_end
    ), '[]'::jsonb)
  );
$$;
