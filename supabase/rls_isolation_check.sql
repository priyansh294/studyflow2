-- =============================================================================
-- StudyFlow 2.0 RLS Tenant Isolation Check
-- Run inside a transaction in Supabase SQL Editor (rolls back at the end).
-- Verifies SRS Section 2 & Section 6:
--   "Check that one account cannot read another account's private data."
--   "A habit log must also belong to a habit owned by the same user."
-- =============================================================================

begin;

do $$
declare
  v_user_a uuid := '00000000-0000-0000-0000-00000000000a';
  v_user_b uuid := '00000000-0000-0000-0000-00000000000b';
  v_habit_a uuid;
  v_count integer;
begin
  -- Create two throwaway auth users for the transaction
  insert into auth.users (id, email) values (v_user_a, 'alice-rls-test@studyflow.local')
    on conflict (id) do nothing;
  insert into auth.users (id, email) values (v_user_b, 'bob-rls-test@studyflow.local')
    on conflict (id) do nothing;

  -- Act as User A
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a, 'role', 'authenticated')::text, true);

  insert into public.habits (user_id, name, frequency)
    values (v_user_a, 'Alice Private Habit', 'daily')
    returning id into v_habit_a;

  insert into public.habit_logs (habit_id, user_id, log_date, completed)
    values (v_habit_a, v_user_a, current_date, true);

  insert into public.daily_checkins (user_id, checkin_date, mood, sleep_hours)
    values (v_user_a, current_date, 4, 7.5);

  insert into public.reflections (user_id, month_start, note)
    values (v_user_a, date_trunc('month', current_date)::date, 'Alice private note');

  insert into public.period_tasks (user_id, title, period_type, period_start)
    values (v_user_a, 'Alice weekly task', 'weekly', date_trunc('week', current_date)::date);

  -- Switch to User B
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b, 'role', 'authenticated')::text, true);

  select count(*) into v_count from public.habits where user_id = v_user_a;
  assert v_count = 0, 'FAIL: User B can read User A habits!';

  select count(*) into v_count from public.habit_logs where user_id = v_user_a;
  assert v_count = 0, 'FAIL: User B can read User A habit_logs!';

  select count(*) into v_count from public.daily_checkins where user_id = v_user_a;
  assert v_count = 0, 'FAIL: User B can read User A daily_checkins!';

  select count(*) into v_count from public.reflections where user_id = v_user_a;
  assert v_count = 0, 'FAIL: User B can read User A reflections!';

  select count(*) into v_count from public.period_tasks where user_id = v_user_a;
  assert v_count = 0, 'FAIL: User B can read User A period_tasks!';

  -- Ensure User B cannot log against User A's habit
  begin
    insert into public.habit_logs (habit_id, user_id, log_date, completed)
      values (v_habit_a, v_user_b, current_date, true);
    raise exception 'FAIL: User B inserted a habit_log for User A habit!';
  exception
    when insufficient_privilege or foreign_key_violation then
      null; -- Expected!
  end;

  raise notice 'PASS: All RLS isolation and cross-owner habit_log checks succeeded.';
end;
$$;

rollback;
