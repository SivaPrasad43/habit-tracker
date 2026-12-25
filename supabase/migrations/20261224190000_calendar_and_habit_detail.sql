-- What Calendar and Habit Detail read. Both build on private.habit_entries, like every other
-- count in the app.

-- Same rules as before, now with an optional habit, so the history of one habit does not have to
-- go through all the others.
drop function private.habit_entries(date, date);
create function private.habit_entries(p_from date, p_to date, p_habit_id uuid default null)
returns table (habit_id uuid, day date, status public.log_status, is_quiet boolean)
language sql
stable
set search_path = ''
as $$
  with days as (
    select p_from + n as day
    from generate_series(0, p_to - p_from) as n
  ),
  planned as (
    select s.habit_id, d.day
    from public.habit_schedules s
    join public.habits h on h.id = s.habit_id
    join days d
      on d.day >= s.effective_from
      and (s.effective_to is null or d.day <= s.effective_to)
      and (h.archived_on is null or d.day < h.archived_on)
      and (s.active_days >> extract(dow from d.day)::integer) & 1 = 1
    where s.user_id = (select auth.uid())
      and (p_habit_id is null or s.habit_id = p_habit_id)
  ),
  logged as (
    select l.habit_id, l.log_date as day, l.status
    from public.habit_logs l
    where l.user_id = (select auth.uid())
      and l.log_date between p_from and p_to
      and (p_habit_id is null or l.habit_id = p_habit_id)
  )
  select
    habit_id,
    day,
    logged.status,
    logged.status is null
      and day < (select private.user_today((select auth.uid())))
      and not exists (
        select 1
        from public.travel_periods t
        where t.user_id = (select auth.uid()) and day between t.start_date and t.end_date
      )
  from planned
  full join logged using (habit_id, day);
$$;

-- Every habit and day that was planned or logged, with what was written about it.
-- The order is complete, so the rows can be read in pages.
create function public.get_habit_entries(p_from date, p_to date, p_habit_id uuid default null)
returns table (
  habit_id uuid,
  day date,
  status public.log_status,
  is_quiet boolean,
  logged_at timestamptz,
  effort smallint,
  feeling text,
  note text
)
language sql
stable
set search_path = ''
as $$
  select e.habit_id, e.day, e.status, e.is_quiet, l.logged_at, l.effort, l.feeling, l.note
  from private.habit_entries(p_from, p_to, p_habit_id) e
  left join public.habit_logs l on l.habit_id = e.habit_id and l.log_date = e.day
  order by e.day, e.habit_id;
$$;

-- All-time numbers of one habit. Always one row.
--   best_run  most logged days without a quiet one in between. Trips, days off and today, while
--             it is still open, do not end a run.
create function public.get_habit_stats(p_habit_id uuid)
returns table (active_days integer, easier_days integer, best_run integer)
language sql
stable
set search_path = ''
as $$
  with history as (
    select least(
      (
        select min(s.effective_from) from public.habit_schedules s
        where s.habit_id = p_habit_id and s.user_id = (select auth.uid())
      ),
      (
        select min(l.log_date) from public.habit_logs l
        where l.habit_id = p_habit_id and l.user_id = (select auth.uid())
      )
    ) as first_day
  ),
  counted as (
    select e.status, count(*) filter (where e.is_quiet) over (order by e.day) as run
    from history
    cross join lateral private.habit_entries(
      history.first_day, private.user_today((select auth.uid())), p_habit_id
    ) e
    where e.status is not null or e.is_quiet
  ),
  runs as (
    select
      count(*) as active_days,
      count(*) filter (where status = 'easier') as easier_days
    from counted
    where status is not null
    group by run
  )
  select
    coalesce(sum(active_days), 0)::integer,
    coalesce(sum(easier_days), 0)::integer,
    coalesce(max(active_days), 0)::integer
  from runs;
$$;

grant execute on function
  private.habit_entries(date, date, uuid),
  public.get_habit_entries(date, date, uuid),
  public.get_habit_stats(uuid)
to authenticated;
