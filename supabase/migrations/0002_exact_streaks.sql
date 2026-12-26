CREATE OR REPLACE FUNCTION public.get_habit_streaks(p_as_of date DEFAULT CURRENT_DATE)
RETURNS TABLE(habit_id uuid, current_streak integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH completed_days AS (
    SELECT DISTINCT hl.habit_id, hl.log_date
    FROM public.habit_logs hl
    WHERE hl.user_id = auth.uid()
      AND hl.completed = true
      AND hl.log_date <= p_as_of
  ),
  grouped AS (
    SELECT
      habit_id,
      log_date,
      log_date - (ROW_NUMBER() OVER (PARTITION BY habit_id ORDER BY log_date))::int AS grp
    FROM completed_days
  ),
  streaks AS (
    SELECT
      habit_id,
      MAX(log_date) AS last_day,
      COUNT(*)::int AS len
    FROM grouped
    GROUP BY habit_id, grp
  )
  SELECT
    h.id AS habit_id,
    COALESCE(s.len, 0) AS current_streak
  FROM public.habits h
  LEFT JOIN streaks s
    ON s.habit_id = h.id
   AND s.last_day >= p_as_of - 1
  WHERE h.user_id = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.get_habit_streaks(date) TO authenticated;