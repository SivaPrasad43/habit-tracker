begin;
\ir helpers.psql
select no_plan();

select tests.create_user('aaaaaaaa-0000-0000-0000-000000000000');
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');

-- Creating
create temporary table created as
  select public.save_habit('Breathwork', 'mind', 'morning', 127, '10 min', '3 min', 'wind', 'Bed') as id;
select results_eq(
  $$select name, category::text, day_window::text, target_label, easier_label, icon, room, sort_order
    from public.habits$$,
  $$values ('Breathwork', 'mind', 'morning', '10 min', '3 min', 'wind', 'Bed', 1)$$,
  'save_habit stores the habit'
);
select results_eq(
  $$select effective_from, effective_to, active_days::integer from public.habit_schedules$$,
  $$values (tests.today(), null::date, 127)$$,
  'a new habit is scheduled from today'
);
select public.save_habit('Journal', 'mind', 'evening', 127, '1 page');
select is((select sort_order from public.habits where name = 'Journal'), 2, 'new habits go last');

-- Validation
select throws_ok($$select public.save_habit('  ', 'mind', 'morning', 127, 'x')$$, '23514', null, 'a blank name is rejected');
select throws_ok($$select public.save_habit('x', 'mind', 'morning', 0, 'x')$$, '23514', null, 'at least one weekday is required');
select throws_ok($$select public.save_habit('x', 'mind', 'morning', 128, 'x')$$, '23514', null, 'only seven weekdays exist');
select is((select count(*) from public.habits), 2::bigint, 'a rejected habit leaves nothing behind');

-- Editing on the day it was created
select public.save_habit('Breathwork', 'mind', 'morning', 62, '10 min', p_habit_id => (select id from created));
select results_eq(
  $$select effective_from, effective_to, active_days::integer from public.habit_schedules
    where habit_id = (select id from created)$$,
  $$values (tests.today(), null::date, 62)$$,
  'a same-day schedule change replaces the schedule'
);

-- Editing later keeps history
update public.habit_schedules set effective_from = tests.today() - 14, active_days = 127
  where habit_id = (select id from created);
create temporary table counts_before as
  select day, scheduled from public.get_day_summaries(tests.today() - 14, tests.today() - 1);
select public.save_habit('Breathwork', 'mind', 'morning', tests.only_on(tests.today()), '12 min',
  p_habit_id => (select id from created));
select results_eq(
  $$select effective_from, effective_to, active_days::integer from public.habit_schedules
    where habit_id = (select id from created) order by effective_from$$,
  $$values (tests.today() - 14, tests.today() - 1, 127),
           (tests.today(), null::date, tests.only_on(tests.today()))$$,
  'a later schedule change starts a new version today'
);
select results_eq(
  $$select day, scheduled from public.get_day_summaries(tests.today() - 14, tests.today() - 1)$$,
  $$select day, scheduled from counts_before$$,
  'past counts do not move when the schedule changes'
);
select results_eq(
  $$select scheduled from public.get_day_summaries(tests.today(), tests.today() + 1)$$,
  $$values (2), (1)$$,
  'the new weekdays apply from today'
);
select public.save_habit('Morning breath', 'body', 'morning', tests.only_on(tests.today()), '12 min',
  p_habit_id => (select id from created));
select is(
  (select count(*) from public.habit_schedules where habit_id = (select id from created)),
  2::bigint, 'editing only the details does not add a schedule version'
);
select throws_ok(
  $$insert into public.habit_schedules (habit_id, effective_from, active_days)
    values ((select id from created), tests.today() + 7, 127)$$,
  '23P01', null, 'overlapping schedules are rejected'
);
select public.archive_habit((select id from public.habits where name = 'Journal'));
select throws_ok(
  $$select public.save_habit('Journal', 'mind', 'evening', 127, 'x',
      p_habit_id => (select id from public.habits where name = 'Journal'))$$,
  'P0002', null, 'an archived habit cannot be edited'
);

-- Logging
select lives_ok(
  $$insert into public.habit_logs (habit_id, log_date, status) values ((select id from created), tests.today(), 'done')$$,
  'today can be logged'
);
select throws_ok(
  $$insert into public.habit_logs (habit_id, log_date, status) values ((select id from created), tests.today(), 'easier')$$,
  '23505', null, 'one log per habit per day'
);
select throws_ok(
  $$insert into public.habit_logs (habit_id, log_date, status) values ((select id from created), tests.today() + 1, 'done')$$,
  '23514', null, 'a future day cannot be logged'
);
select throws_ok(
  $$update public.habit_logs set log_date = tests.today() + 1$$,
  '23514', null, 'a log cannot be moved to a future day'
);

-- The same moment is a different day for users at the two ends of the world.
select throws_ok(
  format($$insert into public.habit_logs (habit_id, log_date, status) values ((select id from created), %L, 'done')$$,
    private.local_date(now(), 'Pacific/Kiritimati') + 1),
  '23514', null, 'tomorrow is refused in any timezone'
);
update public.profiles set timezone = 'Pacific/Kiritimati';
delete from public.habit_logs;
select lives_ok(
  format($$insert into public.habit_logs (habit_id, log_date, status) values ((select id from created), %L, 'done')$$,
    private.local_date(now(), 'Pacific/Kiritimati')),
  'the user''s own today is accepted at UTC+14'
);
delete from public.habit_logs;
update public.profiles set timezone = 'Pacific/Pago_Pago';
select throws_ok(
  format($$insert into public.habit_logs (habit_id, log_date, status) values ((select id from created), %L, 'done')$$,
    private.local_date(now(), 'Pacific/Kiritimati')),
  '23514', null, 'the same date is still the future at UTC-11'
);

select throws_ok(
  $$insert into public.travel_periods (start_date, end_date) values ('2026-12-26', '2026-12-29'), ('2026-12-29', '2027-01-02')$$,
  '23P01', null, 'trips cannot overlap'
);
select throws_ok(
  $$insert into public.travel_periods (start_date, end_date) values ('2026-12-29', '2026-12-26')$$,
  '23514', null, 'a trip cannot end before it starts'
);

select * from finish();
rollback;
