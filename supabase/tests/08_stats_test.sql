begin;
\ir helpers.psql
select no_plan();

-- Someone whose day starts hours before UTC, with everything that has ever made counts disagree.
select tests.create_user('aaaaaaaa-0000-0000-0000-000000000000', 'Asia/Kolkata');
select tests.create_user('bbbbbbbb-0000-0000-0000-000000000000', 'Asia/Kolkata');

create function tests.local_today() returns date
language sql stable as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

create temporary table h (n integer, owner uuid, id uuid);
grant select, insert on h to authenticated;

create function tests.add_history() returns void
language plpgsql as $$
declare
  v_today date := tests.local_today();
begin
  insert into h
    select n, auth.uid(), public.save_habit(
      'Habit ' || n,
      (enum_range(null::public.habit_category))[1 + n % 4],
      (enum_range(null::public.day_window))[1 + n % 2],
      -- Every day, workdays, and two single weekdays.
      (array[127, 62, 127, 4, 32])[n], 'x', 'y'
    )
    from generate_series(1, 5) as n;
  update public.habit_schedules set effective_from = v_today - 400 where user_id = auth.uid();

  insert into public.habit_logs (habit_id, log_date, status)
    select h.id, v_today - ago, (case when ago % 5 = 0 then 'easier' else 'done' end)::public.log_status
    from h, generate_series(0, 400) as ago
    where h.owner = auth.uid() and (ago * 3 + h.n) % 7 < 5;

  -- Trips, one of them right now.
  insert into public.travel_periods (start_date, end_date) values
    (v_today - 100, v_today - 90), (v_today - 1, v_today + 2);
  -- A schedule that changed on the way, and a habit that was archived.
  update public.habit_schedules set effective_to = v_today - 21
    where habit_id = (select id from h where n = 1 and owner = auth.uid());
  insert into public.habit_schedules (habit_id, effective_from, active_days)
    values ((select id from h where n = 1 and owner = auth.uid()), v_today - 20, 42);
  update public.habits set archived_on = v_today - 12
    where id = (select id from h where n = 3 and owner = auth.uid());
end;
$$;

select tests.login('bbbbbbbb-0000-0000-0000-000000000000');
select tests.add_history();
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');
select tests.add_history();

-- The three ranges of the Stats screen, and the 12 weeks behind its suggestions.
create temporary table ranges as
  select * from (values
    ('7 days', tests.local_today() - 6),
    ('30 days', tests.local_today() - 29),
    ('year', date_trunc('year', tests.local_today())::date),
    ('12 weeks', tests.local_today() - 83),
    ('more than a year', tests.local_today() - 400)
  ) as r (name, first_day);

-- What the calendar shows, added up from its single entries.
create temporary table calendar as
  select
    r.name,
    (count(*) filter (where e.status = 'done'))::integer as done,
    (count(*) filter (where e.status = 'easier'))::integer as easier,
    (count(*) filter (where e.is_quiet))::integer as quiet
  from ranges r
  cross join lateral public.get_habit_entries(r.first_day, tests.local_today()) e
  group by r.name;

select results_eq(
  $$select count(*)::integer from calendar$$, array[5], 'every range has something to compare'
);
select results_eq(
  $$select done > 0, easier > 0, quiet > 0 from calendar where name = '12 weeks'$$,
  $$values (true, true, true)$$, 'and there is some of each kind'
);
select results_eq(
  $$select r.name, sum(s.done)::integer, sum(s.easier)::integer, sum(s.quiet)::integer
    from ranges r
    cross join lateral public.get_day_summaries(r.first_day, tests.local_today()) s
    group by r.name order by r.name$$,
  $$select * from calendar order by name$$,
  'the overall rhythm matches the calendar in every range'
);
select results_eq(
  $$select r.name, sum(s.done)::integer, sum(s.easier)::integer, sum(s.quiet)::integer
    from ranges r
    cross join lateral public.get_category_stats(r.first_day, tests.local_today()) s
    group by r.name order by r.name$$,
  $$select * from calendar order by name$$,
  'the categories match the calendar in every range'
);
select results_eq(
  $$select r.name, sum(s.done)::integer, sum(s.easier)::integer, sum(s.quiet)::integer
    from ranges r
    cross join lateral public.get_habit_weekdays(r.first_day, tests.local_today()) s
    group by r.name order by r.name$$,
  $$select * from calendar order by name$$,
  'the weekdays match the calendar in every range'
);

select results_eq(
  $$select * from public.get_habit_weekdays(tests.local_today() - 83, tests.local_today())$$,
  $$select
      habit_id,
      extract(dow from day)::integer as weekday,
      (count(*) filter (where status = 'done'))::integer,
      (count(*) filter (where status = 'easier'))::integer,
      (count(*) filter (where is_quiet))::integer
    from public.get_habit_entries(tests.local_today() - 83, tests.local_today())
    group by 1, 2 order by 1, 2$$,
  'each habit and weekday has the counts of its own days'
);
select is_empty(
  $$select 1 from public.get_habit_weekdays(tests.local_today() - 83, tests.local_today()) w
    join h on h.id = w.habit_id where h.owner <> auth.uid()$$,
  'nobody sees the pattern of someone else'
);

select * from finish();
rollback;
