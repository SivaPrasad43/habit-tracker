-- The parts of Cadence's schema that could behave differently on Amplify.

create extension if not exists btree_gist with schema extensions;

create schema private;
grant usage on schema private to authenticated;

create table public.profiles (
  id text primary key references auth."user" (id) on delete cascade,
  display_name text not null check (char_length(display_name) <= 80),
  avatar_url text check (avatar_url ~ '^https://' and char_length(avatar_url) <= 2048),
  timezone text
);

create table public.reminders (
  user_id text primary key default auth.uid() references public.profiles (id) on delete cascade,
  remind_at time not null check (extract(second from remind_at) = 0),
  next_run_at timestamptz not null
);
create index reminders_next_run_idx on public.reminders (next_run_at);

create table public.push_subscriptions (
  endpoint text primary key check (
    char_length(endpoint) <= 2048
    and endpoint ~ '^https://([a-z0-9-]+\.)*(google\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)/'
  ),
  user_id text not null default auth.uid() references public.profiles (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}=*$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}=*$'),
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id, created_at);

-- Only here to prove that a text user id works in an exclusion constraint.
create table public.travel_periods (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.uid() references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  check (end_date >= start_date),
  exclude using gist (user_id with =, daterange(start_date, end_date, '[]') with &&)
);

alter table public.profiles enable row level security;
alter table public.reminders enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.travel_periods enable row level security;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Users create their own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users edit their own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "Users manage their own reminder" on public.reminders
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users read their own devices" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users manage their own trips" on public.travel_periods
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert (id, display_name, avatar_url), update (timezone)
  on public.profiles to authenticated;
grant select, delete, insert (user_id, remind_at), update (remind_at)
  on public.reminders to authenticated;
grant select on public.push_subscriptions to authenticated;
grant select, insert, delete on public.travel_periods to authenticated;
-- The reminder function removes devices that are gone.
grant select, delete on public.push_subscriptions to service_role;

create function private.next_reminder(p_remind_at time, p_timezone text, p_after timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select min(at)
  from (
    select ((p_after at time zone coalesce(p_timezone, 'UTC'))::date + n + p_remind_at)
      at time zone coalesce(p_timezone, 'UTC') as at
    from generate_series(0, 2) as n
  ) as days
  where at > p_after;
$$;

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

create trigger reminders_plan
  before insert or update of remind_at on public.reminders
  for each row execute function private.plan_reminder();

create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.push_subscriptions as existing (endpoint, user_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
  set user_id = excluded.user_id, created_at = now()
  where existing.p256dh = excluded.p256dh and existing.auth = excluded.auth;

  if not found then
    raise exception 'The keys do not belong to this device' using errcode = 'check_violation';
  end if;
end;
$$;

-- Hands out what is due, once. Also says when to look again for everyone it touched.
create function public.claim_due_reminders()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  with due as (
    select r.user_id, r.next_run_at
    from public.reminders r
    where r.next_run_at <= now()
    order by r.next_run_at
    limit 1000
    for update skip locked
  ),
  claimed as (
    update public.reminders r
    set next_run_at = private.next_reminder(r.remind_at, p.timezone, now())
    from due d, public.profiles p
    where r.user_id = d.user_id and p.id = r.user_id
    returning r.user_id, p.display_name, d.next_run_at as due_at, r.next_run_at
  )
  select jsonb_build_object(
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', c.display_name,
        'due_at', c.due_at,
        'devices', (
          select jsonb_agg(jsonb_build_object(
            'endpoint', s.endpoint, 'keys', jsonb_build_object('p256dh', s.p256dh, 'auth', s.auth)
          ))
          from public.push_subscriptions s
          where s.user_id = c.user_id
        )
      ))
      from claimed c
      where c.due_at > now() - interval '1 hour'
        and exists (select 1 from public.push_subscriptions s where s.user_id = c.user_id)
    ), '[]'),
    'next', coalesce((select jsonb_agg(distinct c.next_run_at) from claimed c), '[]')
  );
$$;

-- For the daily check. Overdue ones are included, because their alarm went missing.
create function public.upcoming_reminders(p_before timestamptz)
returns table (next_run_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct r.next_run_at from public.reminders r where r.next_run_at < p_before order by 1;
$$;

revoke execute on all functions in schema public from public;
revoke execute on all functions in schema private from public;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.claim_due_reminders() to service_role;
grant execute on function public.upcoming_reminders(timestamptz) to service_role;
