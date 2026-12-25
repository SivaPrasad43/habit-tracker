-- Reminders: a time per habit, the devices to reach, and the timer that wakes the sender.
--
-- Every minute the timer looks for due reminders. When there are any it calls the send-reminders
-- Edge Function, which claims them here and sends one notification per person and device.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- The next time a clock in the given timezone shows a time.
create function private.next_reminder(p_remind_at time, p_timezone text, p_after timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select min(at)
  from (
    select (private.local_date(p_after, p_timezone) + n + p_remind_at)
      at time zone coalesce(p_timezone, 'UTC') as at
    from generate_series(0, 2) as n
  ) as days
  where at > p_after;
$$;

-- Not part of habits, because next_run_at changes every day.
create table public.habit_reminders (
  habit_id uuid primary key,
  user_id uuid not null default auth.uid(),
  remind_at time not null check (extract(second from remind_at) = 0),
  next_run_at timestamptz not null,
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);

comment on column public.habit_reminders.remind_at is 'Clock time in the user''s own timezone.';
comment on column public.habit_reminders.next_run_at is
  'When to look at it next, which is every day. Whether to send is decided then.';

create index habit_reminders_user_idx on public.habit_reminders (user_id);
-- Finds what is due without looking at everyone.
create index habit_reminders_next_run_idx on public.habit_reminders (next_run_at);

-- One row per browser that wants notifications.
create table public.push_subscriptions (
  -- The sender posts to this address, so only the push services of the browsers are allowed.
  endpoint text primary key check (
    char_length(endpoint) <= 2048
    and endpoint ~ '^https://([a-z0-9-]+\.)*(google\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)/'
  ),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}=*$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}=*$'),
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id, created_at);

alter table public.habit_reminders enable row level security;
alter table public.push_subscriptions enable row level security;

create policy "Users manage their own reminders" on public.habit_reminders
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users read their own devices" on public.push_subscriptions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users remove their own devices" on public.push_subscriptions
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- next_run_at is left out: only the triggers below set it, which is why they are security definer.
grant select, delete, insert (habit_id, user_id, remind_at), update (remind_at)
  on public.habit_reminders to authenticated;
-- Devices are added with save_push_subscription.
grant select, delete on public.push_subscriptions to authenticated;

create function private.plan_reminder()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.next_run_at := private.next_reminder(
    new.remind_at, (select timezone from public.profiles where id = new.user_id), now()
  );
  return new;
end;
$$;

create trigger habit_reminders_plan
  before insert or update of remind_at on public.habit_reminders
  for each row execute function private.plan_reminder();

-- Moving to another timezone moves every reminder with it.
create function private.replan_reminders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.habit_reminders
  set next_run_at = private.next_reminder(remind_at, new.timezone, now())
  where user_id = new.id;
  return null;
end;
$$;

create trigger profiles_replan_reminders
  after update of timezone on public.profiles
  for each row
  when (old.timezone is distinct from new.timezone)
  execute function private.replan_reminders();

-- Creates or edits a habit together with its schedule and reminder. A new schedule applies from
-- today; earlier days keep the one they had. Without a time the reminder is removed.
drop function public.save_habit(
  text, public.habit_category, public.day_window, integer, text, text, text, text, uuid
);
create function public.save_habit(
  p_name text,
  p_category public.habit_category,
  p_day_window public.day_window,
  p_active_days integer,
  p_target_label text,
  p_easier_label text default null,
  p_icon text default 'sparkles',
  p_room text default null,
  p_habit_id uuid default null,
  p_remind_at time default null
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
  else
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
  end if;

  if p_remind_at is null then
    delete from public.habit_reminders where habit_id = v_habit_id;
  else
    insert into public.habit_reminders (habit_id, user_id, remind_at)
    values (v_habit_id, v_user_id, p_remind_at)
    on conflict (habit_id) do update
    set remind_at = excluded.remind_at
    -- Saving the same time again must not skip a reminder that is due right now.
    where habit_reminders.remind_at <> excluded.remind_at;
  end if;

  return v_habit_id;
end;
$$;

-- Turns notifications on for a browser. A browser that somebody else used before moves to the
-- person who is signed in now, which row level security alone would not allow. It has to know the
-- keys that belong to the address, so nobody can take a device away by its address.
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  c_most_devices constant integer := 10;
begin
  insert into public.push_subscriptions as existing (endpoint, user_id, p256dh, auth)
  values (p_endpoint, v_user_id, p_p256dh, p_auth)
  on conflict (endpoint) do update
  set user_id = excluded.user_id, created_at = now()
  where existing.p256dh = excluded.p256dh and existing.auth = excluded.auth;

  if not found then
    raise exception 'The keys do not belong to this device' using errcode = 'check_violation';
  end if;

  delete from public.push_subscriptions
  where endpoint in (
    select endpoint from public.push_subscriptions
    where user_id = v_user_id
    order by created_at desc, endpoint
    offset c_most_devices
  );
end;
$$;

-- Same rules as before, now also for another user than the one signed in, which the sender needs.
-- Row level security still applies to everyone else.
drop function private.habit_entries(date, date, uuid);
create function private.habit_entries(
  p_from date, p_to date, p_habit_id uuid default null, p_user_id uuid default auth.uid()
)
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
    where s.user_id = p_user_id
      and (p_habit_id is null or s.habit_id = p_habit_id)
  ),
  logged as (
    select l.habit_id, l.log_date as day, l.status
    from public.habit_logs l
    where l.user_id = p_user_id
      and l.log_date between p_from and p_to
      and (p_habit_id is null or l.habit_id = p_habit_id)
  )
  select
    habit_id,
    day,
    logged.status,
    logged.status is null
      and day < (select private.user_today(p_user_id))
      and not exists (
        select 1
        from public.travel_periods t
        where t.user_id = p_user_id and day between t.start_date and t.end_date
      )
  from planned
  full join logged using (habit_id, day);
$$;

-- Hands out what is due, one row per person, and plans the next day at the same moment. Rows that
-- another call is working on are skipped, so nothing is ever sent twice.
--
-- Left out: habits that are logged, not planned that day, archived or paused by a trip, people
-- without a device, and anything more than an hour late, for example after an outage.
create function public.claim_due_reminders(p_token text)
returns table (habits jsonb, is_easier_day boolean, devices jsonb)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_token is distinct from (
    select decrypted_secret from vault.decrypted_secrets where name = 'reminder_sender_token'
  ) then
    raise exception 'Only the timer may ask for reminders' using errcode = 'insufficient_privilege';
  end if;

  return query
  with due as (
    select r.habit_id, r.next_run_at
    from public.habit_reminders r
    where r.next_run_at <= now()
    order by r.next_run_at
    limit 1000
    for update skip locked
  ),
  claimed as (
    update public.habit_reminders r
    set next_run_at = private.next_reminder(r.remind_at, p.timezone, now())
    from due d, public.profiles p
    where r.habit_id = d.habit_id and p.id = r.user_id
    returning
      r.habit_id, r.user_id, d.next_run_at as due_at,
      private.local_date(d.next_run_at, p.timezone) as day
  ),
  still_open as (
    select c.user_id, c.day, h.id, h.name, h.target_label, h.easier_label, h.day_window, h.sort_order
    from claimed c
    join public.habits h on h.id = c.habit_id
    join lateral private.habit_entries(c.day, c.day, c.habit_id, c.user_id) e on e.status is null
    where c.due_at > now() - interval '1 hour'
      and not exists (
        select 1 from public.travel_periods t
        where t.user_id = c.user_id and c.day between t.start_date and t.end_date
      )
  ),
  -- Named apart from the output columns, which PL/pgSQL would mix up with them.
  person as (
    select
      o.user_id,
      o.day,
      jsonb_agg(
        jsonb_build_object(
          'id', o.id, 'name', o.name, 'target', o.target_label, 'easier', o.easier_label
        )
        order by o.day_window, o.sort_order, o.name
      ) as open_habits
    from still_open o
    group by o.user_id, o.day
  )
  select
    p.open_habits,
    exists (select 1 from public.easier_days ed where ed.user_id = p.user_id and ed.day = p.day),
    jsonb_agg(
      jsonb_build_object(
        'endpoint', s.endpoint, 'keys', jsonb_build_object('p256dh', s.p256dh, 'auth', s.auth)
      )
    )
  from person p
  join public.push_subscriptions s on s.user_id = p.user_id
  group by p.user_id, p.day, p.open_habits;
end;
$$;

-- Proves to the sender that the timer is calling. It opens nothing else, because pg_net keeps the
-- headers of a waiting request where other database roles can read them.
select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'reminder_sender_token',
  'Sent by the reminder timer, checked by claim_due_reminders'
);

-- Does nothing until the address of the sender is stored in Vault as reminder_sender_url.
create function private.wake_reminder_sender()
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_url text := (
    select decrypted_secret from vault.decrypted_secrets where name = 'reminder_sender_url'
  );
begin
  if v_url is null
    or not exists (select 1 from public.habit_reminders where next_run_at <= now())
  then
    return;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Reminder-Token',
      (select decrypted_secret from vault.decrypted_secrets where name = 'reminder_sender_token')
    ),
    timeout_milliseconds := 30000
  );
end;
$$;

select cron.schedule('send-reminders', '* * * * *', 'select private.wake_reminder_sender()');
-- The timer writes down every run and never cleans up.
select cron.schedule(
  'trim-timer-history', '17 3 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$
);

-- When habits with a reminder usually get logged, in minutes after midnight. Days that were
-- filled in later say nothing about the time and are left out.
create function public.get_usual_log_times(p_from date, p_to date)
returns table (habit_id uuid, usual_minute integer, logs integer)
language sql
stable
set search_path = ''
as $$
  select
    l.habit_id,
    (percentile_disc(0.5) within group (
      order by extract(hour from local.at) * 60 + extract(minute from local.at)
    ))::integer,
    count(*)::integer
  from public.habit_reminders r
  join public.habit_logs l on l.habit_id = r.habit_id and l.log_date between p_from and p_to
  join public.profiles p on p.id = r.user_id
  cross join lateral (
    select l.logged_at at time zone coalesce(p.timezone, 'UTC') as at
  ) as local
  where r.user_id = (select auth.uid()) and local.at::date = l.log_date
  group by l.habit_id;
$$;

grant execute on function
  private.habit_entries(date, date, uuid, uuid),
  public.save_habit(
    text, public.habit_category, public.day_window, integer, text, text, text, text, uuid, time
  ),
  public.save_push_subscription(text, text, text),
  public.get_usual_log_times(date, date)
to authenticated;
