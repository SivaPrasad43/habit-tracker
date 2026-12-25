-- Local sample data. Loaded by `supabase db reset`, never sent to a hosted project.
-- Sign in as one of these people with `pnpm dev:login`. They have no password.
--
--   maya@cadence.test   half a year of history, matching the designs
--   new@cadence.test    nothing yet, for the empty states
--   day6@cadence.test   6 active days, one short of the first badge
--   day7@cadence.test   7 active days, the first badge
--   day60@cadence.test  60 active days, a finished journey
--
-- Every date is relative to today, so the screens always look current.

-- Where the reminder timer finds the send-reminders function, from inside the database container.
select vault.create_secret('http://kong:8000/functions/v1/send-reminders', 'reminder_sender_url');

insert into auth.users (
  instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email, now(),
  '{"provider": "email", "providers": ["email"]}', jsonb_build_object('full_name', full_name),
  now(), now(), '', '', '', ''
from (values
  ('11111111-1111-4111-8111-111111111111'::uuid, 'maya@cadence.test', 'Maya Lin'),
  ('22222222-2222-4222-8222-222222222222'::uuid, 'new@cadence.test', 'Sam Rivera'),
  ('33333333-3333-4333-8333-333333333306'::uuid, 'day6@cadence.test', 'Ana Reyes'),
  ('33333333-3333-4333-8333-333333333307'::uuid, 'day7@cadence.test', 'Ivo Brandt'),
  ('33333333-3333-4333-8333-333333333360'::uuid, 'day60@cadence.test', 'Noor Haddad')
) as people (id, email, full_name);

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select id, id, jsonb_build_object('sub', id, 'email', email), 'email', now(), now(), now()
from auth.users
where email like '%@cadence.test';

do $$
declare
  c_maya constant uuid := '11111111-1111-4111-8111-111111111111';
  v_today date := private.user_today(c_maya);
  v_history_start date := v_today - 181;
  v_journey_start date := v_today - 25;
begin
  insert into public.habits
    (id, user_id, name, category, icon, room, day_window, target_label, easier_label, sort_order)
  values
    ('a0000000-0000-4000-8000-000000000001', c_maya, 'Morning Hydrate', 'health', 'glass-water', 'Kitchen', 'morning', '500ml', null, 1),
    ('a0000000-0000-4000-8000-000000000002', c_maya, 'Breathwork', 'mind', 'wind', 'Bed', 'morning', '10 min', '3 min', 2),
    ('a0000000-0000-4000-8000-000000000003', c_maya, 'Deep Work', 'focus', 'brain', 'Desk', 'morning', '90 min', null, 3),
    ('a0000000-0000-4000-8000-000000000004', c_maya, 'Mobility Flow', 'body', 'person-standing', 'Mat', 'morning', '20 min', '5 min', 4),
    ('a0000000-0000-4000-8000-000000000005', c_maya, 'Evening Journal', 'mind', 'book-open', 'Couch', 'evening', '1 page', '1 line', 5),
    ('a0000000-0000-4000-8000-000000000006', c_maya, 'No Caffeine After 2 PM', 'health', 'coffee', 'Kitchen', 'evening', 'All afternoon', 'Tea', 6);

  insert into public.habit_schedules (habit_id, user_id, effective_from, active_days)
  select id, c_maya, v_history_start, 127 from public.habits where user_id = c_maya;

  insert into public.easier_days (user_id, day)
  select c_maya, v_today - n from unnest(array[18, 11, 4]) as n;

  insert into public.travel_periods (user_id, start_date, end_date) values
    (c_maya, v_today - 60, v_today - 57),
    (c_maya, v_today + 3, v_today + 6);

  -- Older history. Maya began the 60-day journey later, so these days must not start it.
  alter table public.habit_logs disable trigger habit_logs_record_progress;
  insert into public.habit_logs (habit_id, user_id, log_date, status, logged_at)
  select h.id, c_maya, d.day, 'done',
    d.day + case h.day_window when 'morning' then time '07:30' else time '20:30' end
  from public.habits h
  cross join (select v_history_start + n as day, n from generate_series(0, 155) as n) as d
  where h.user_id = c_maya
    and d.n % 9 <> 4
    and d.day not between v_today - 60 and v_today - 57
    and (d.n * 5 + h.sort_order * 3) % 7 < 5;
  alter table public.habit_logs enable trigger habit_logs_record_progress;

  -- The journey so far: 24 active days, with quiet days 16 and 8 days ago.
  insert into public.habit_logs (habit_id, user_id, log_date, status, logged_at, effort, feeling, note)
  select h.id, c_maya, d.day,
    case when e.day is not null and h.easier_label is not null then 'easier' else 'done' end::public.log_status,
    d.day + case h.day_window when 'morning' then time '07:30' else time '20:30' end,
    case when h.sort_order = 2 then 1 + d.ago % 4 end,
    case when h.sort_order = 2 and d.ago in (1, 3) then 'Calm' end,
    case when h.sort_order = 2 and d.ago = 1 then 'Slept well, this one was easy.' end
  from public.habits h
  cross join (select v_today - ago as day, ago from generate_series(1, 25) as ago) as d
  left join public.easier_days e on e.user_id = c_maya and e.day = d.day
  where h.user_id = c_maya
    and d.ago not in (8, 16)
    and (d.ago * 3 + h.sort_order) % 8 <> 0;

  insert into public.habit_reminders (habit_id, user_id, remind_at)
  select id, c_maya, case name when 'Breathwork' then time '07:15' else time '20:30' end
  from public.habits
  where user_id = c_maya and name in ('Breathwork', 'Evening Journal');

  -- Today is under way: the first two are done, four are still open.
  insert into public.habit_logs (habit_id, user_id, log_date, status)
  select id, c_maya, v_today, 'done' from public.habits
  where user_id = c_maya and sort_order <= 2;
end;
$$;

-- People at turning points of the journey: one habit, and a quiet day after every four active ones.
do $$
declare
  v_person record;
  v_habit_id uuid;
begin
  for v_person in
    select p.id, private.user_today(p.id) as today, t.active_days
    from (values ('day6', 6), ('day7', 7), ('day60', 60)) as t (name, active_days)
    join auth.users u on u.email = t.name || '@cadence.test'
    join public.profiles p on p.id = u.id
  loop
    insert into public.habits (user_id, name, category, icon, day_window, target_label, easier_label)
    values (v_person.id, 'Evening Walk', 'body', 'footprints', 'evening', '20 min', '5 min')
    returning id into v_habit_id;

    insert into public.habit_schedules (habit_id, user_id, effective_from, active_days)
    values (v_habit_id, v_person.id, v_person.today - v_person.active_days * 5 / 4, 127);

    insert into public.habit_logs (habit_id, user_id, log_date, status, logged_at)
    select v_habit_id, v_person.id, day, 'done', day + time '18:30'
    from generate_series(0, v_person.active_days - 1) as n
    cross join lateral (select v_person.today - n - n / 4 as day) as d;
  end loop;
end;
$$;
