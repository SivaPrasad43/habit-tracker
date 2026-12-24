begin;
\ir helpers.psql
select no_plan();

select tests.create_user('aaaaaaaa-0000-0000-0000-000000000000');
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');

-- Two daily habits for the last ten days, plus one that is never scheduled in the range.
create temporary table h as
  select n, public.save_habit('Habit ' || n, (array['mind', 'body', 'focus'])[n]::public.habit_category,
    'morning', 127, 'x', 'y') as id
  from generate_series(1, 3) n;
update public.habit_schedules set effective_from = tests.today() - 10;
update public.habit_schedules set effective_from = tests.today() - 40, effective_to = tests.today() - 30
  where habit_id = (select id from h where n = 3);

insert into public.habit_logs (habit_id, log_date, status) values
  ((select id from h where n = 1), tests.today() - 5, 'done'),
  ((select id from h where n = 2), tests.today() - 5, 'easier'),
  ((select id from h where n = 1), tests.today() - 4, 'done'),
  ((select id from h where n = 1), tests.today() - 2, 'done'),
  ((select id from h where n = 3), tests.today() - 2, 'done'),
  ((select id from h where n = 1), tests.today(), 'done');
insert into public.easier_days (day) values (tests.today() - 5);
insert into public.travel_periods (start_date, end_date) values (tests.today() - 2, tests.today() - 1);

select results_eq(
  $$select * from public.get_day_summaries(tests.today() - 5, tests.today() + 1)$$,
  $$values
    (tests.today() - 5, 2, 1, 1, 0, true,  false),
    (tests.today() - 4, 2, 1, 0, 1, false, false),
    (tests.today() - 3, 2, 0, 0, 2, false, false),
    (tests.today() - 2, 3, 2, 0, 0, false, true),
    (tests.today() - 1, 2, 0, 0, 0, false, true),
    (tests.today(),     2, 1, 0, 0, false, false),
    (tests.today() + 1, 2, 0, 0, 0, false, false)$$,
  'day summaries: easier counts, travel and today are never quiet, unplanned logs still count'
);
select results_eq(
  $$select day, scheduled from public.get_day_summaries(tests.today() - 12, tests.today() - 9)$$,
  $$values (tests.today() - 12, 0), (tests.today() - 11, 0), (tests.today() - 10, 2), (tests.today() - 9, 2)$$,
  'days before a habit began are returned with nothing scheduled'
);
select results_eq(
  $$select name, status::text from public.get_habits_for_day(tests.today() - 5)$$,
  $$values ('Habit 1', 'done'), ('Habit 2', 'easier')$$,
  'the day list carries each habit''s status'
);
select results_eq(
  $$select name, status::text from public.get_habits_for_day(tests.today())$$,
  $$values ('Habit 1', 'done'), ('Habit 2', null)$$,
  'today lists what is still open'
);

-- One weekday mask bit per day of a full week
select public.save_habit('Only today', 'health', 'evening', tests.only_on(tests.today()), 'x');
select results_eq(
  $$select count(*)::integer from generate_series(0, 6) n, public.get_habits_for_day(tests.today() + n) d
    where d.name = 'Only today'$$,
  array[1], 'a one-day-a-week habit appears once a week'
);
select isnt_empty(
  $$select 1 from public.get_habits_for_day(tests.today()) where name = 'Only today'$$,
  'and on the right weekday'
);

-- Today, Calendar and Stats must agree
create temporary table totals as
  select sum(done)::integer as done, sum(easier)::integer as easier, sum(quiet)::integer as quiet
  from public.get_day_summaries(tests.today() - 60, tests.today());
select results_eq(
  $$select sum(done)::integer, sum(easier)::integer, sum(quiet)::integer
    from public.get_category_stats(tests.today() - 60, tests.today())$$,
  $$select * from totals$$, 'category totals equal the calendar totals'
);
select results_eq(
  $$select sum(done)::integer, sum(easier)::integer, sum(quiet)::integer
    from public.get_weekday_pattern(tests.today() - 60, tests.today())$$,
  $$select * from totals$$, 'weekday totals equal the calendar totals'
);
select results_eq(
  $$select sum((status = 'done')::integer)::integer, sum((status = 'easier')::integer)::integer
    from generate_series(0, 60) n, public.get_habits_for_day(tests.today() - n)$$,
  $$select done, easier from totals$$, 'day lists equal the calendar totals'
);

select * from finish();
rollback;
