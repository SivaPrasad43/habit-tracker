-- Every count shown in the app comes from private.habit_entries, so Today, Calendar and Stats
-- cannot disagree.
--
-- All functions run with the caller's rights: row level security still applies. The explicit
-- user_id filters are there for the query planner.

-- One row per habit and day that was planned or logged.
--   status    null when nothing was logged.
--   is_quiet  a planned day that has passed without a log. Today is still open and travel is
--             time off, so neither is ever quiet.
create function private.habit_entries(p_from date, p_to date)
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
    join days d
      on d.day >= s.effective_from
      and (s.effective_to is null or d.day <= s.effective_to)
      and (s.active_days >> extract(dow from d.day)::integer) & 1 = 1
    where s.user_id = (select auth.uid())
  ),
  logged as (
    select l.habit_id, l.log_date as day, l.status
    from public.habit_logs l
    where l.user_id = (select auth.uid()) and l.log_date between p_from and p_to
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

create function public.get_day_summaries(p_from date, p_to date)
returns table (
  day date,
  scheduled integer,
  done integer,
  easier integer,
  quiet integer,
  is_easier_day boolean,
  is_travel boolean
)
language sql
stable
set search_path = ''
as $$
  with totals as (
    select
      e.day,
      count(*)::integer as scheduled,
      (count(*) filter (where e.status = 'done'))::integer as done,
      (count(*) filter (where e.status = 'easier'))::integer as easier,
      (count(*) filter (where e.is_quiet))::integer as quiet
    from private.habit_entries(p_from, p_to) e
    group by e.day
  )
  select
    d.day,
    coalesce(t.scheduled, 0),
    coalesce(t.done, 0),
    coalesce(t.easier, 0),
    coalesce(t.quiet, 0),
    exists (
      select 1 from public.easier_days ed
      where ed.user_id = (select auth.uid()) and ed.day = d.day
    ),
    exists (
      select 1 from public.travel_periods tp
      where tp.user_id = (select auth.uid()) and d.day between tp.start_date and tp.end_date
    )
  from (select p_from + n as day from generate_series(0, p_to - p_from) as n) d
  left join totals t using (day)
  order by d.day;
$$;

create function public.get_habits_for_day(p_day date)
returns table (
  habit_id uuid,
  name text,
  category public.habit_category,
  icon text,
  room text,
  day_window public.day_window,
  target_label text,
  easier_label text,
  status public.log_status,
  logged_at timestamptz,
  effort smallint,
  feeling text,
  note text
)
language sql
stable
set search_path = ''
as $$
  select
    h.id, h.name, h.category, h.icon, h.room, h.day_window, h.target_label, h.easier_label,
    l.status, l.logged_at, l.effort, l.feeling, l.note
  from private.habit_entries(p_day, p_day) e
  join public.habits h on h.id = e.habit_id
  left join public.habit_logs l on l.habit_id = e.habit_id and l.log_date = e.day
  order by h.day_window, h.sort_order, h.name;
$$;

create function public.get_category_stats(p_from date, p_to date)
returns table (category public.habit_category, done integer, easier integer, quiet integer)
language sql
stable
set search_path = ''
as $$
  select
    h.category,
    (count(*) filter (where e.status = 'done'))::integer,
    (count(*) filter (where e.status = 'easier'))::integer,
    (count(*) filter (where e.is_quiet))::integer
  from private.habit_entries(p_from, p_to) e
  join public.habits h on h.id = e.habit_id
  group by h.category
  order by h.category;
$$;

-- weekday: 0 is Sunday.
create function public.get_weekday_pattern(p_from date, p_to date)
returns table (weekday integer, done integer, easier integer, quiet integer)
language sql
stable
set search_path = ''
as $$
  select
    extract(dow from e.day)::integer,
    (count(*) filter (where e.status = 'done'))::integer,
    (count(*) filter (where e.status = 'easier'))::integer,
    (count(*) filter (where e.is_quiet))::integer
  from private.habit_entries(p_from, p_to) e
  group by 1
  order by 1;
$$;

-- Creates or edits a habit together with its schedule. A new schedule applies from today;
-- earlier days keep the one they had.
create function public.save_habit(
  p_name text,
  p_category public.habit_category,
  p_day_window public.day_window,
  p_active_days integer,
  p_target_label text,
  p_easier_label text default null,
  p_icon text default 'sparkles',
  p_room text default null,
  p_habit_id uuid default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := private.user_today(v_user_id);
  v_habit_id uuid;
  v_current public.habit_schedules;
begin
  if p_habit_id is null then
    insert into public.habits (
      user_id, name, category, day_window, target_label, easier_label, icon, room, sort_order
    )
    values (
      v_user_id, p_name, p_category, p_day_window, p_target_label, p_easier_label, p_icon, p_room,
      (select coalesce(max(sort_order), 0) + 1 from public.habits where user_id = v_user_id)
    )
    returning id into v_habit_id;

    insert into public.habit_schedules (habit_id, user_id, effective_from, active_days)
    values (v_habit_id, v_user_id, v_today, p_active_days);

    return v_habit_id;
  end if;

  -- This update also locks the habit, so two edits cannot change its schedule at once.
  update public.habits
  set name = p_name,
      category = p_category,
      day_window = p_day_window,
      target_label = p_target_label,
      easier_label = p_easier_label,
      icon = p_icon,
      room = p_room
  where id = p_habit_id and user_id = v_user_id and archived_at is null
  returning id into v_habit_id;

  if not found then
    raise exception 'Habit not found' using errcode = 'no_data_found';
  end if;

  select * into v_current
  from public.habit_schedules
  where habit_id = v_habit_id and effective_to is null;

  if v_current.active_days is distinct from p_active_days then
    if v_current.effective_from >= v_today then
      update public.habit_schedules
      set active_days = p_active_days
      where habit_id = v_habit_id and effective_from = v_current.effective_from;
    else
      update public.habit_schedules
      set effective_to = v_today - 1
      where habit_id = v_habit_id and effective_from = v_current.effective_from;

      insert into public.habit_schedules (habit_id, user_id, effective_from, active_days)
      values (v_habit_id, v_user_id, v_today, p_active_days);
    end if;
  end if;

  return v_habit_id;
end;
$$;

grant execute on function
  private.habit_entries(date, date),
  public.get_day_summaries(date, date),
  public.get_habits_for_day(date),
  public.get_category_stats(date, date),
  public.get_weekday_pattern(date, date),
  public.save_habit(
    text, public.habit_category, public.day_window, integer, text, text, text, text, uuid
  )
to authenticated;
