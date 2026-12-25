-- What Stats reads for its suggestions: how each habit goes on each weekday. It replaces the
-- pattern over all habits together, which could not say which habit a dip belongs to.

drop function public.get_weekday_pattern(date, date);

-- weekday: 0 is Sunday.
create function public.get_habit_weekdays(p_from date, p_to date)
returns table (habit_id uuid, weekday integer, done integer, easier integer, quiet integer)
language sql
stable
set search_path = ''
as $$
  select
    e.habit_id,
    extract(dow from e.day)::integer,
    (count(*) filter (where e.status = 'done'))::integer,
    (count(*) filter (where e.status = 'easier'))::integer,
    (count(*) filter (where e.is_quiet))::integer
  from private.habit_entries(p_from, p_to) e
  group by 1, 2
  order by 1, 2;
$$;

grant execute on function public.get_habit_weekdays(date, date) to authenticated;
