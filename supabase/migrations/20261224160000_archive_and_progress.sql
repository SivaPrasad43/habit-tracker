-- Archiving and restoring habits, and the numbers behind the journey.

-- A day instead of a moment, like every other date here, so an archived habit can take part in
-- the per-day counts.
alter table public.habits add column archived_on date;
update public.habits
set archived_on = private.local_date(
  archived_at, (select timezone from public.profiles where id = habits.user_id)
)
where archived_at is not null;
alter table public.habits drop column archived_at;

comment on column public.habits.archived_on is
  'First day the habit is no longer planned. Null while it is active.';

-- Same as before, except that a habit stops being planned on the day it is archived.
create or replace function private.habit_entries(p_from date, p_to date)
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

-- Creates or edits a habit together with its schedule. A new schedule applies from today;
-- earlier days keep the one they had.
create or replace function public.save_habit(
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
  where id = p_habit_id and user_id = v_user_id and archived_on is null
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

-- Stops planning a habit from today on. Its history stays and still counts.
create function public.archive_habit(p_habit_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.habits
  set archived_on = private.user_today(user_id)
  where id = p_habit_id and user_id = auth.uid() and archived_on is null;

  if not found then
    raise exception 'Habit not found' using errcode = 'no_data_found';
  end if;
end;
$$;

-- Plans an archived habit again from today, on the weekdays it had. The days in between stay
-- unplanned, so coming back never adds quiet days.
create function public.restore_habit(p_habit_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_today date := private.user_today(auth.uid());
  v_archived_on date;
  v_current public.habit_schedules;
begin
  select archived_on into v_archived_on
  from public.habits
  where id = p_habit_id and user_id = auth.uid() and archived_on is not null
  for update;

  if not found then
    raise exception 'Habit not found' using errcode = 'no_data_found';
  end if;

  if v_archived_on < v_today then
    select * into v_current
    from public.habit_schedules
    where habit_id = p_habit_id and effective_to is null;

    if v_current.effective_from >= v_archived_on then
      -- This version never applied, so it can simply start today.
      update public.habit_schedules
      set effective_from = v_today
      where habit_id = p_habit_id and effective_from = v_current.effective_from;
    else
      update public.habit_schedules
      set effective_to = v_archived_on - 1
      where habit_id = p_habit_id and effective_from = v_current.effective_from;

      insert into public.habit_schedules (habit_id, user_id, effective_from, active_days)
      values (p_habit_id, auth.uid(), v_today, v_current.active_days);
    end if;
  end if;

  update public.habits set archived_on = null where id = p_habit_id;
end;
$$;

-- Always one row, also for someone who has not logged anything yet.
--   active_days   days with at least one log, ever.
--   journey_days  the same, since the latest journey began.
create function public.get_journey_progress()
returns table (active_days integer, journey_days integer, is_complete boolean)
language sql
stable
set search_path = ''
as $$
  with journey as (
    select started_on, completed_on
    from public.journeys
    where user_id = (select auth.uid())
    order by started_on desc
    limit 1
  ),
  active as (
    select distinct log_date from public.habit_logs where user_id = (select auth.uid())
  )
  select
    count(*)::integer,
    (count(*) filter (where log_date >= (select started_on from journey)))::integer,
    coalesce((select completed_on is not null from journey), false)
  from active;
$$;

grant execute on function
  public.archive_habit(uuid),
  public.restore_habit(uuid),
  public.get_journey_progress()
to authenticated;
