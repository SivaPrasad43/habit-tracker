-- The 60-day journey and badges. Users can read these; only the triggers below write them.
--
-- Rules:
--   * A journey starts with the first log and advances one step per active day (a day with at
--     least one log). Quiet days pause it, nothing ever resets it.
--   * It completes on the 60th active day. A new one never starts by itself.
--   * Badges stay earned, even if a log is removed later.

create table public.journeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  started_on date not null,
  completed_on date,
  created_at timestamptz not null default now(),
  check (completed_on >= started_on),
  unique (user_id, started_on)
);

create unique index journeys_one_active_idx on public.journeys (user_id)
  where completed_on is null;

create table public.user_badges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_key public.badge_key not null,
  earned_on date not null,
  primary key (user_id, badge_key)
);

alter table public.journeys enable row level security;
alter table public.user_badges enable row level security;

create policy "Users read their own journeys" on public.journeys
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users read their own badges" on public.user_badges
  for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.journeys, public.user_badges to authenticated;

create function private.advance_journey(p_user_id uuid, p_first_day date)
returns void
language plpgsql
set search_path = ''
as $$
declare
  c_journey_length constant integer := 60;
  v_journey public.journeys;
begin
  insert into public.journeys (user_id, started_on)
  select p_user_id, p_first_day
  where not exists (select 1 from public.journeys where user_id = p_user_id)
  on conflict do nothing;

  select * into v_journey
  from public.journeys
  where user_id = p_user_id and completed_on is null
  for update;

  if not found then
    return;
  end if;

  -- Filling in an earlier day moves the start back, unless it belongs to a finished journey.
  if p_first_day < v_journey.started_on and not exists (
    select 1 from public.journeys where user_id = p_user_id and completed_on >= p_first_day
  ) then
    update public.journeys set started_on = p_first_day where id = v_journey.id;
    v_journey.started_on := p_first_day;
  end if;

  with active_days as (
    select log_date, row_number() over (order by log_date) as day_number
    from public.habit_logs
    where user_id = p_user_id and log_date >= v_journey.started_on
    group by log_date
  ),
  milestones (day_number, badge_key) as (
    values
      (7, 'seven_day_fire'::public.badge_key),
      (21, 'twenty_one_day_save'),
      (30, 'thirty_day_hero'),
      (c_journey_length, 'sixty_day_peak')
  ),
  awarded as (
    insert into public.user_badges (user_id, badge_key, earned_on)
    select p_user_id, milestones.badge_key, active_days.log_date
    from milestones
    join active_days using (day_number)
    on conflict do nothing
  )
  update public.journeys
  set completed_on = active_days.log_date
  from active_days
  where journeys.id = v_journey.id and active_days.day_number = c_journey_length;
end;
$$;

-- Runs once per statement, so a bulk insert costs one pass per user instead of one per row.
create function private.record_log_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changed record;
begin
  for v_changed in
    select user_id, min(log_date) as first_day from inserted group by user_id
  loop
    perform private.advance_journey(v_changed.user_id, v_changed.first_day);

    -- The first log after coming home completes the trip.
    insert into public.user_badges (user_id, badge_key, earned_on)
    select v_changed.user_id, 'travel_pro', min(inserted.log_date)
    from inserted
    where inserted.user_id = v_changed.user_id
      and inserted.log_date > (
        select min(end_date) from public.travel_periods where user_id = v_changed.user_id
      )
    having count(*) > 0
    on conflict do nothing;
  end loop;
  return null;
end;
$$;

create trigger habit_logs_record_progress
  after insert on public.habit_logs
  referencing new table as inserted
  for each statement execute function private.record_log_progress();

create function private.award_easier_grace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_badges (user_id, badge_key, earned_on)
  values (new.user_id, 'easier_grace', new.day)
  on conflict do nothing;
  return null;
end;
$$;

create trigger easier_days_award_badge
  after insert on public.easier_days
  for each row execute function private.award_easier_grace();
