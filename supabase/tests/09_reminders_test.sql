begin;
\ir helpers.psql
select no_plan();

-- When a clock shows the time next
select is(private.next_reminder('08:00', 'Asia/Kolkata', '2026-12-25 02:00+00'), '2026-12-25 02:30+00',
  'later today, in the timezone of the user');
select is(private.next_reminder('08:00', 'Asia/Kolkata', '2026-12-25 02:30+00'), '2026-12-26 02:30+00',
  'at the time itself, the next one is tomorrow');
select is(private.next_reminder('20:00', 'America/Los_Angeles', '2026-12-31 23:00+00'), '2027-01-01 04:00+00',
  'the day in the timezone counts, not the one in UTC');
select is(private.next_reminder('08:00', 'America/New_York', '2026-03-07 14:00+00'), '2026-03-08 12:00+00',
  'stays at the same clock time when summer time begins');
select is(private.next_reminder('02:30', 'America/New_York', '2026-03-08 05:00+00'), '2026-03-08 07:30+00',
  'a time that the clocks skip still comes');
select is(private.next_reminder('08:00', null, '2026-12-25 09:00+00'), '2026-12-26 08:00+00',
  'no timezone counts as UTC');

select tests.create_user('aaaaaaaa-0000-0000-0000-000000000000');
select tests.create_user('bbbbbbbb-0000-0000-0000-000000000000');

-- Saving a habit with a reminder
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');
create temporary table read as
  select public.save_habit('Read', 'mind', 'evening', 127, '15 pages', '2 pages', p_remind_at => '20:30') as id;
select results_eq(
  $$select remind_at, next_run_at from public.habit_reminders$$,
  $$select '20:30'::time, (
      tests.today() + '20:30'::time + case when now()::time < '20:30' then '0 days' else '1 day' end::interval
    ) at time zone 'UTC'$$,
  'a new habit gets its reminder'
);
select throws_ok($$update public.habit_reminders set next_run_at = now()$$, '42501', null,
  'users cannot decide when the sender looks');
select throws_ok($$update public.habit_reminders set remind_at = '08:00:30'$$, '23514', null,
  'a reminder is on the minute');
update public.profiles set timezone = 'Asia/Kolkata';
select is(
  (select (next_run_at at time zone 'Asia/Kolkata')::time from public.habit_reminders), '20:30',
  'moving to another timezone keeps the clock time'
);
update public.profiles set timezone = 'UTC';
select public.save_habit('Read', 'mind', 'evening', 127, '15 pages', '2 pages',
  p_habit_id => (select id from read), p_remind_at => '21:00');
select is((select remind_at from public.habit_reminders), '21:00', 'the time can change');
select public.save_habit('Read', 'mind', 'evening', 127, '15 pages', '2 pages', p_habit_id => (select id from read));
select is_empty($$select 1 from public.habit_reminders$$, 'without a time there is no reminder');

-- Devices
create function pg_temp.add_device(p_name text, p_auth text default repeat('a', 22)) returns void
language sql as $$
  select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/' || p_name, repeat('k', 87), p_auth)
$$;
select pg_temp.add_device('laptop');
select pg_temp.add_device('laptop');
select is((select count(*) from public.push_subscriptions), 1::bigint, 'a browser is stored once');
select throws_ok(
  $$insert into public.push_subscriptions (endpoint, p256dh, auth)
    values ('https://fcm.googleapis.com/x', repeat('k', 87), repeat('a', 22))$$,
  '42501', null, 'devices are only added through the function'
);
select throws_ok(
  format($$select public.save_push_subscription(%L, repeat('k', 87), repeat('a', 22))$$, address),
  '23514', null, 'refuses ' || address
) from unnest(array[
  'http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://example.com/fcm.googleapis.com/x',
  'https://fcm.googleapis.com@example.com/x', 'https://fcm.googleapis.com.example.com/x',
  'https://evilgoogleapis.com/x', 'https://fcm.googleapis.com:22/x'
]) as address;
select lives_ok(
  format($$select public.save_push_subscription(%L, repeat('k', 87), repeat('a', 22))$$, address),
  'accepts ' || address
) from unnest(array[
  'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/x',
  'https://wns2-by3p.notify.windows.com/w/?token=x'
]) as address;
select pg_temp.add_device('extra-' || n) from generate_series(1, 12) as n;
select is((select count(*) from public.push_subscriptions), 10::bigint, 'keeps ten devices at most');

select tests.login('bbbbbbbb-0000-0000-0000-000000000000');
reset role;
delete from public.push_subscriptions;
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');
select pg_temp.add_device('shared');
select tests.login('bbbbbbbb-0000-0000-0000-000000000000');
select throws_ok($$select pg_temp.add_device('shared', repeat('b', 22))$$, '23514', null,
  'knowing the address is not enough to take a device over');
select pg_temp.add_device('shared');
select is((select count(*) from public.push_subscriptions), 1::bigint, 'a browser follows who is signed in');
reset role;
select is((select count(*) from public.push_subscriptions), 1::bigint, 'and leaves the person before');
delete from public.push_subscriptions;

-- Claiming. Each habit is due a minute ago, and all but the first two should stay silent.
create function tests.token() returns text language sql as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'reminder_sender_token'
$$;
create function tests.make_due(p_name text, p_ago interval default '1 minute') returns void language sql as $$
  update public.habit_reminders set next_run_at = now() - p_ago
  where habit_id in (select id from public.habits where name = p_name)
$$;
-- Around midnight a minute ago was yesterday, so days are counted from there.
create function tests.due_day() returns date language sql stable as $$
  select ((now() - interval '1 minute') at time zone 'UTC')::date
$$;

select tests.login('aaaaaaaa-0000-0000-0000-000000000000');
select pg_temp.add_device('laptop');
select pg_temp.add_device('phone');
select public.save_habit(name, 'mind', 'morning', active_days, '10 min', '3 min', p_remind_at => '08:00')
from (values
  ('First', 127), ('Second', 127), ('Logged', 127), ('Archived', 127), ('Not due', 127), ('Too late', 127),
  ('Another weekday', 127 - tests.only_on(tests.due_day()))
) as h (name, active_days);
reset role;
update public.habit_schedules set effective_from = tests.today() - 5;
insert into public.habit_logs (habit_id, user_id, log_date, status)
  select id, user_id, tests.due_day(), 'easier' from public.habits where name = 'Logged';
update public.habits set archived_on = tests.due_day() where name = 'Archived';
select tests.make_due(name) from public.habits where name not in ('Not due', 'Too late');
select tests.make_due('Too late', '61 minutes');
update public.habit_reminders set next_run_at = now() + interval '1 hour'
  where habit_id = (select id from public.habits where name = 'Not due');

-- Another person, on a trip
select tests.login('bbbbbbbb-0000-0000-0000-000000000000');
select pg_temp.add_device('tablet');
select public.save_habit('Away', 'mind', 'morning', 127, '10 min', p_remind_at => '08:00');
insert into public.travel_periods (start_date, end_date) values (tests.due_day(), tests.due_day() + 1);
reset role;
update public.habit_schedules set effective_from = tests.today() - 5;
select tests.make_due('Away');

set local role service_role;
select throws_ok($$select * from public.claim_due_reminders('wrong')$$, '42501', null, 'the token must match');
select throws_ok($$select * from public.claim_due_reminders(null)$$, '42501', null, 'the token is required');
reset role;
create temporary table claimed as select * from public.claim_due_reminders(tests.token());
select results_eq(
  $$select h ->> 'name', h ->> 'target', h ->> 'easier'
    from claimed, jsonb_array_elements(habits) h$$,
  $$values ('First', '10 min', '3 min'), ('Second', '10 min', '3 min')$$,
  'one row per person, with only what is planned and still open'
);
select results_eq(
  $$select is_easier_day, (
      select string_agg(d ->> 'endpoint', ' ' order by d ->> 'endpoint') from jsonb_array_elements(devices) d
    ) from claimed$$,
  $$values (false, 'https://fcm.googleapis.com/fcm/send/laptop https://fcm.googleapis.com/fcm/send/phone')$$,
  'with every device of that person'
);
select is_empty($$select * from public.claim_due_reminders(tests.token())$$, 'nothing is handed out twice');
select is_empty($$select 1 from public.habit_reminders where next_run_at <= now()$$, 'all of them are planned again');

insert into public.easier_days (user_id, day) values ('aaaaaaaa-0000-0000-0000-000000000000', tests.due_day());
select tests.make_due('First');
select results_eq($$select is_easier_day from public.claim_due_reminders(tests.token())$$, array[true],
  'knows about an Easier Day');
delete from public.push_subscriptions;
select tests.make_due('First');
select is_empty($$select * from public.claim_due_reminders(tests.token())$$, 'nobody is reminded without a device');

-- The timer
create function tests.requests() returns bigint language sql as $$
  select count(*) from net.http_request_queue where url = 'https://sender.test/'
$$;
delete from vault.secrets where name = 'reminder_sender_url';
select tests.make_due('First');
select private.wake_reminder_sender();
select is(tests.requests(), 0::bigint, 'the timer waits until it knows the address of the sender');
select vault.create_secret('https://sender.test/', 'reminder_sender_url');
select private.wake_reminder_sender();
select is(tests.requests(), 1::bigint, 'the timer calls the sender when something is due');
select is(
  (select headers ->> 'X-Reminder-Token' from net.http_request_queue where url = 'https://sender.test/'),
  tests.token(), 'and proves who it is'
);
update public.habit_reminders set next_run_at = now() + interval '1 hour';
select private.wake_reminder_sender();
select is(tests.requests(), 1::bigint, 'and stays quiet otherwise');
select is(
  (select schedule from cron.job where command = 'select private.wake_reminder_sender()' and active),
  '* * * * *', 'it looks every minute'
);

-- When habits usually get logged
update public.profiles set timezone = 'Asia/Kolkata' where id = 'aaaaaaaa-0000-0000-0000-000000000000';
delete from public.habit_logs;
insert into public.habit_logs (habit_id, user_id, log_date, status, logged_at)
select id, user_id, '2026-12-01'::date + n, 'done',
  ('2026-12-01'::date + n + case n when 4 then '3 days 09:00'::interval else make_interval(mins => 480 + n * 10) end)
    at time zone 'Asia/Kolkata'
from public.habits, generate_series(0, 4) as n
where name = 'First';
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');
select results_eq(
  $$select usual_minute, logs from public.get_usual_log_times('2026-12-01', '2026-12-10')$$,
  $$values (490, 4)$$, 'the middle of the times, without the day that was filled in later'
);
reset role;

select * from finish();
rollback;
