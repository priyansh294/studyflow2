create or replace function public.get_habit_streaks(p_as_of date default current_date)
returns table (habit_id uuid, current_streak integer)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_habit record;
  v_effective_end date;
  v_created date;
  v_streak integer;
  v_cursor date;
  v_req integer;
  v_cnt integer;
  v_week_start date;
  v_current_week date;
  v_created_week date;
  v_month_start date;
  v_current_month date;
  v_created_month date;
begin
  for v_habit in
    select id, frequency, goal_target, created_at::date as created_date, archived_at::date as archived_date
    from public.habits
    where user_id = auth.uid()
  loop
    -- Backfilling: start at the earliest tick if it is before the creation date.
    select least(v_habit.created_date, min(hl.log_date)) into v_created
    from public.habit_logs hl
    where hl.habit_id = v_habit.id and hl.user_id = auth.uid() and hl.completed = true;
    v_effective_end := case
      when v_habit.archived_date is not null and v_habit.archived_date < p_as_of
        then v_habit.archived_date
      else p_as_of
    end;

    if v_effective_end < v_created then
      habit_id := v_habit.id;
      current_streak := 0;
      return next;
      continue;
    end if;

    v_streak := 0;

    if v_habit.frequency = 'daily' then
      v_cursor := v_effective_end;
      if v_cursor = p_as_of and not exists (
        select 1 from public.habit_logs hl
        where hl.habit_id = v_habit.id and hl.user_id = auth.uid()
          and hl.log_date = p_as_of and hl.completed = true
      ) then
        v_cursor := p_as_of - 1;
      end if;

      while v_cursor >= v_created loop
        if exists (
          select 1 from public.habit_logs hl
          where hl.habit_id = v_habit.id and hl.user_id = auth.uid()
            and hl.log_date = v_cursor and hl.completed = true
        ) then
          v_streak := v_streak + 1;
          v_cursor := v_cursor - 1;
        else
          exit;
        end if;
      end loop;

    elsif v_habit.frequency = 'weekly' then
      v_req := greatest(1, coalesce(v_habit.goal_target, 1));
      v_created_week := date_trunc('week', v_created)::date;
      v_current_week := date_trunc('week', p_as_of)::date;
      v_week_start := date_trunc('week', v_effective_end)::date;

      select count(*)::int into v_cnt
      from public.habit_logs hl
      where hl.habit_id = v_habit.id and hl.user_id = auth.uid()
        and hl.completed = true
        and hl.log_date >= v_week_start
        and hl.log_date <= least(v_week_start + 6, p_as_of);

      if v_week_start = v_current_week and v_cnt < v_req then
        v_week_start := v_week_start - 7;
      end if;

      while v_week_start >= v_created_week loop
        select count(*)::int into v_cnt
        from public.habit_logs hl
        where hl.habit_id = v_habit.id and hl.user_id = auth.uid()
          and hl.completed = true
          and hl.log_date >= v_week_start
          and hl.log_date <= least(v_week_start + 6, p_as_of);

        if v_cnt >= v_req then
          v_streak := v_streak + 1;
          v_week_start := v_week_start - 7;
        else
          exit;
        end if;
      end loop;

    else -- monthly
      v_req := greatest(1, coalesce(v_habit.goal_target, 1));
      v_created_month := date_trunc('month', v_created)::date;
      v_current_month := date_trunc('month', p_as_of)::date;
      v_month_start := date_trunc('month', v_effective_end)::date;

      select count(*)::int into v_cnt
      from public.habit_logs hl
      where hl.habit_id = v_habit.id and hl.user_id = auth.uid()
        and hl.completed = true
        and hl.log_date >= v_month_start
        and hl.log_date <= least((v_month_start + interval '1 month - 1 day')::date, p_as_of);

      if v_month_start = v_current_month and v_cnt < v_req then
        v_month_start := (v_month_start - interval '1 month')::date;
      end if;

      while v_month_start >= v_created_month loop
        select count(*)::int into v_cnt
        from public.habit_logs hl
        where hl.habit_id = v_habit.id and hl.user_id = auth.uid()
          and hl.completed = true
          and hl.log_date >= v_month_start
          and hl.log_date <= least((v_month_start + interval '1 month - 1 day')::date, p_as_of);

        if v_cnt >= v_req then
          v_streak := v_streak + 1;
          v_month_start := (v_month_start - interval '1 month')::date;
        else
          exit;
        end if;
      end loop;
    end if;

    habit_id := v_habit.id;
    current_streak := v_streak;
    return next;
  end loop;
end;
$$;
