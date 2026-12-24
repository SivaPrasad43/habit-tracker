begin;
\ir helpers.psql
select no_plan();

select tests.create_user('aaaaaaaa-0000-0000-0000-000000000000');
-- Each schedule version of a habit, as "first day, last day, weekdays" counted from today.
create function tests.schedules(p_habit_id uuid) returns setof text
language sql as $$
  select concat_ws(' ', effective_from - tests.today(), coalesce((effective_to - tests.today())::text, 'open'), active_days)
  from public.habit_schedules where habit_id = p_habit_id order by effective_from
$$;
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');

create temporary table h as
  select public.save_habit('Read', 'mind', 'evening', 127, '15 pages') as id;
update public.habit_schedules set effective_from = tests.today() - 10;
insert into public.habit_logs (habit_id, log_date, status) values
  ((select id from h), tests.today() - 1, 'done'),
  ((select id from h), tests.today(), 'done');

create temporary table before as
  select * from public.get_day_summaries(tests.today() - 12, tests.today() - 1);

-- Archiving
select public.archive_habit((select id from h));
select results_eq(
  $$select * from public.get_day_summaries(tests.today() - 12, tests.today() - 1)$$,
  $$select * from before$$, 'archiving does not change the past'
);
select results_eq(
  $$select scheduled, done from public.get_day_summaries(tests.today(), tests.today() + 1)$$,
  $$values (1, 1), (0, 0)$$, 'what was logged today still counts, and nothing more is planned'
);
delete from public.habit_logs where log_date = tests.today();
select is_empty($$select 1 from public.get_habits_for_day(tests.today())$$, 'an archived habit leaves the day list');
select throws_ok($$select public.archive_habit((select id from h))$$, 'P0002', null, 'a habit is archived once');

-- Restoring on the same day undoes it completely
select public.restore_habit((select id from h));
select results_eq($$select tests.schedules((select id from h))$$, array['-10 open 127'], 'a same-day restore leaves the schedule as it was');
select isnt_empty($$select 1 from public.get_habits_for_day(tests.today())$$, 'a restored habit is planned again');
select throws_ok($$select public.restore_habit((select id from h))$$, 'P0002', null, 'only an archived habit can be restored');

-- Restoring after a break: four days off are not quiet days
update public.habits set archived_on = tests.today() - 4;
select public.restore_habit((select id from h));
select results_eq(
  $$select tests.schedules((select id from h))$$, array['-10 -5 127', '0 open 127'],
  'a later restore starts a new schedule version today'
);
select results_eq(
  $$select sum(scheduled)::integer, sum(quiet)::integer
    from public.get_day_summaries(tests.today() - 4, tests.today() - 1)$$,
  $$values (1, 0)$$, 'the break has no quiet days, and its one log still counts'
);

-- A habit archived on the day it was created keeps its weekdays
create temporary table fresh as
  select public.save_habit('Walk', 'body', 'morning', 62, '15 min') as id;
select public.archive_habit((select id from fresh));
update public.habit_schedules set effective_from = tests.today() - 3 where habit_id = (select id from fresh);
update public.habits set archived_on = tests.today() - 3 where id = (select id from fresh);
select public.restore_habit((select id from fresh));
select results_eq(
  $$select tests.schedules((select id from fresh))$$, array['0 open 62'],
  'restoring a habit that was never planned moves its start to today'
);

-- Deleting takes everything with it
delete from public.habits where id = (select id from h);
select is_empty($$select 1 from public.habit_logs$$, 'deleting a habit deletes its logs');
select is((select count(*) from public.habit_schedules), 1::bigint, 'and its schedules');

select * from finish();
rollback;
