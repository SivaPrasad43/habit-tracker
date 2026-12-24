begin;
\ir helpers.psql
select no_plan();

select tests.create_user('aaaaaaaa-0000-0000-0000-000000000000');
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');

create temporary table h as
  select n, public.save_habit('Habit ' || n, 'mind', 'morning', 127, 'x', 'y') as id
  from generate_series(1, 2) n;
update public.habit_schedules set effective_from = tests.today() - 12;

-- Habit 1: two logged, one quiet, three logged around a trip, today still open.
insert into public.habit_logs (habit_id, log_date, status, effort, feeling, note)
select (select id from h where n = 1), tests.today() - ago, status::public.log_status, effort, feeling, note
from (values
  (9, 'done', null, null, null),
  (8, 'done', null, null, null),
  (6, 'easier', 2, 'Calm', 'Phone stayed in the hallway.'),
  (3, 'done', null, null, null),
  (2, 'done', null, null, null)
) as logs (ago, status, effort, feeling, note);
insert into public.travel_periods (start_date, end_date) values (tests.today() - 5, tests.today() - 4);
insert into public.habit_logs (habit_id, log_date, status)
  values ((select id from h where n = 2), tests.today() - 1, 'done');

select results_eq(
  $$select day, status::text, is_quiet, effort::integer, feeling, note
    from public.get_habit_entries(tests.today() - 7, tests.today() - 5, (select id from h where n = 1))$$,
  $$values
    (tests.today() - 7, null, true, null::integer, null, null),
    (tests.today() - 6, 'easier', false, 2, 'Calm', 'Phone stayed in the hallway.'),
    (tests.today() - 5, null, false, null, null, null)$$,
  'entries of one habit carry the reflection, and a trip is not quiet'
);
select results_eq(
  $$select
      day,
      count(*)::integer,
      (count(*) filter (where status = 'done'))::integer,
      (count(*) filter (where status = 'easier'))::integer,
      (count(*) filter (where is_quiet))::integer
    from public.get_habit_entries(tests.today() - 12, tests.today()) group by day order by day$$,
  $$select day, scheduled, done, easier, quiet
    from public.get_day_summaries(tests.today() - 12, tests.today())$$,
  'the calendar adds up to the same day totals as Today'
);

select results_eq(
  $$select * from public.get_habit_stats((select id from h where n = 1))$$,
  $$values (5, 1, 3)$$,
  'a trip and an open today do not end a run, a quiet day does'
);
select results_eq(
  $$select * from public.get_habit_stats((select id from h where n = 2))$$,
  $$values (1, 0, 1)$$, 'each habit has its own numbers'
);
select results_eq(
  $$select * from public.get_habit_stats(public.save_habit('New', 'body', 'evening', 127, 'x'))$$,
  $$values (0, 0, 0)$$, 'a habit without logs still returns a row'
);

-- Changing a past day changes everything that counts it
insert into public.habit_logs (habit_id, log_date, status)
  values ((select id from h where n = 1), tests.today() - 7, 'done');
select results_eq(
  $$select * from public.get_habit_stats((select id from h where n = 1))$$,
  $$values (6, 1, 6)$$, 'filling in the quiet day joins both runs'
);
select results_eq(
  $$select done, quiet from public.get_day_summaries(tests.today() - 7, tests.today() - 7)$$,
  $$values (1, 1)$$, 'and shows up in the day totals'
);

-- Trips
select throws_ok(
  $$insert into public.travel_periods (start_date, end_date)
    values (tests.today() - 4, tests.today() + 1)$$,
  '23P01', null, 'trips cannot overlap'
);
select throws_ok(
  $$insert into public.travel_periods (start_date, end_date)
    values (tests.today() + 5, tests.today() + 4)$$,
  '23514', null, 'a trip cannot end before it starts'
);
update public.travel_periods set end_date = tests.today() - 5;
select results_eq(
  $$select is_quiet from public.get_habit_entries(
      tests.today() - 5, tests.today() - 4, (select id from h where n = 1))$$,
  array[false, true], 'shortening a trip makes the days after it count again'
);

select * from finish();
rollback;
