-- Habits, their versioned schedules, daily logs, easier days and trips.
--
-- Child tables reference habits by (id, user_id) together, so a row can never point at a habit
-- that belongs to someone else.

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  category public.habit_category not null,
  icon text not null default 'sparkles' check (icon ~ '^[a-z0-9-]{1,40}$'),
  room text check (room = btrim(room) and char_length(room) between 1 and 40),
  day_window public.day_window not null,
  target_label text not null
    check (target_label = btrim(target_label) and char_length(target_label) between 1 and 60),
  easier_label text
    check (easier_label = btrim(easier_label) and char_length(easier_label) between 1 and 60),
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create index habits_user_sort_idx on public.habits (user_id, sort_order);

create trigger habits_set_updated_at
  before update on public.habits
  for each row execute function private.set_updated_at();

-- Versioned: a schedule change closes the current row and opens a new one, so past
-- "5 of 6" counts never move.
create table public.habit_schedules (
  habit_id uuid not null,
  user_id uuid not null default auth.uid(),
  effective_from date not null,
  effective_to date,
  active_days smallint not null check (active_days between 1 and 127),
  primary key (habit_id, effective_from),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade,
  check (effective_to >= effective_from),
  constraint habit_schedules_no_overlap exclude using gist (
    habit_id with =,
    daterange(effective_from, effective_to, '[]') with &&
  )
);

comment on column public.habit_schedules.effective_to is 'Last day included. Null means still current.';
comment on column public.habit_schedules.active_days is
  'Seven-bit weekday mask. Sunday is bit 0 (1), Saturday is bit 6 (64).';

create index habit_schedules_user_idx on public.habit_schedules (user_id);

create table public.habit_logs (
  habit_id uuid not null,
  log_date date not null,
  user_id uuid not null default auth.uid(),
  status public.log_status not null,
  logged_at timestamptz not null default now(),
  effort smallint check (effort between 1 and 5),
  feeling text check (char_length(feeling) between 1 and 40),
  note text check (char_length(note) between 1 and 1000),
  primary key (habit_id, log_date),
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);

comment on column public.habit_logs.log_date is 'Calendar day in the user''s own timezone.';

-- Covers every per-day count, so Today, Calendar and Stats never have to visit the table.
create index habit_logs_user_date_idx
  on public.habit_logs (user_id, log_date) include (habit_id, status);

create table public.easier_days (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.travel_periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  check (end_date >= start_date),
  -- Also the index for finding a user's trips by date.
  constraint travel_periods_no_overlap exclude using gist (
    user_id with =,
    daterange(start_date, end_date, '[]') with &&
  )
);

alter table public.habits enable row level security;
alter table public.habit_schedules enable row level security;
alter table public.habit_logs enable row level security;
alter table public.easier_days enable row level security;
alter table public.travel_periods enable row level security;

create policy "Users manage their own habits" on public.habits
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own schedules" on public.habit_schedules
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own logs" on public.habit_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own easier days" on public.easier_days
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own trips" on public.travel_periods
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete
  on public.habits, public.habit_schedules, public.habit_logs, public.easier_days,
     public.travel_periods
  to authenticated;

create function private.reject_future_log()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.log_date > private.user_today(new.user_id) then
    raise exception 'A habit cannot be logged for a future day' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger habit_logs_reject_future
  before insert or update of log_date on public.habit_logs
  for each row execute function private.reject_future_log();
