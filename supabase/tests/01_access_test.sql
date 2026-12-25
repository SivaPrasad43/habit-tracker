begin;
\ir helpers.psql
select no_plan();

-- Two users. A owns one row in every table; B owns nothing but a profile and a habit.
select tests.create_user('aaaaaaaa-0000-0000-0000-000000000000');
select tests.create_user('bbbbbbbb-0000-0000-0000-000000000000');

insert into public.habits (id, user_id, name, category, day_window, target_label) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', 'A habit', 'mind', 'morning', '10 min'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000000', 'B habit', 'mind', 'morning', '10 min');
insert into public.habit_schedules (habit_id, user_id, effective_from, active_days)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', tests.today() - 5, 127);
insert into public.habit_logs (habit_id, user_id, log_date, status)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', tests.today(), 'done');
insert into public.easier_days (user_id, day)
  values ('aaaaaaaa-0000-0000-0000-000000000000', tests.today());
insert into public.travel_periods (user_id, start_date, end_date)
  values ('aaaaaaaa-0000-0000-0000-000000000000', tests.today() + 1, tests.today() + 2);
insert into public.habit_reminders (habit_id, user_id, remind_at)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000000', '08:00');
insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values (
  'aaaaaaaa-0000-0000-0000-000000000000', 'https://fcm.googleapis.com/fcm/send/a', repeat('k', 87), repeat('a', 22)
);

-- Every table in the public schema, found from the catalog so new tables are covered too.
create table tests.tables as
  select
    c.relname::text as name,
    case when c.relname = 'profiles' then 'id' else 'user_id' end as owner_column,
    c.relrowsecurity as has_rls
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p');
grant select on tests.tables to anon, authenticated;

create function tests.rows_of_a(p_table text, p_owner_column text) returns jsonb
language plpgsql security definer as $$
declare
  v_rows jsonb;
begin
  execute format(
    'select jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text) from public.%I t where %I = %L',
    p_table, p_owner_column, 'aaaaaaaa-0000-0000-0000-000000000000'
  ) into v_rows;
  return v_rows;
end;
$$;

-- Number of rows a statement touched, or 'denied'.
create function tests.attempt(p_sql text) returns text
language plpgsql as $$
declare
  v_count bigint;
begin
  execute p_sql;
  get diagnostics v_count = row_count;
  return v_count::text;
exception when insufficient_privilege then
  return 'denied';
end;
$$;

create table tests.before as
  select name, tests.rows_of_a(name, owner_column) as rows from tests.tables;
grant select on tests.before to authenticated;

select ok(has_rls, name || ' has row level security on') from tests.tables order by name;
select ok(rows is not null, name || ' has a row for user A, so the checks below mean something')
  from tests.before order by name;

-- Owner
select tests.login('aaaaaaaa-0000-0000-0000-000000000000');
select is(
  tests.attempt(format('select * from public.%I', name)),
  jsonb_array_length(rows)::text,
  'the owner sees exactly their own rows in ' || name
) from tests.before order by name;
reset role;

-- Another signed-in user
select tests.login('bbbbbbbb-0000-0000-0000-000000000000');
select is(
  tests.attempt(format(
    'select * from public.%I where %I = %L', name, owner_column, 'aaaaaaaa-0000-0000-0000-000000000000'
  )),
  '0',
  'another user cannot read ' || name
) from tests.tables order by name;
select ok(
  tests.attempt(format(
    'delete from public.%I where %I = %L', name, owner_column, 'aaaaaaaa-0000-0000-0000-000000000000'
  )) in ('0', 'denied'),
  'another user cannot delete from ' || name
) from tests.tables order by name;
select ok(
  tests.attempt(format(
    'update public.%I set %I = %L where %I = %L',
    name, owner_column, 'bbbbbbbb-0000-0000-0000-000000000000',
    owner_column, 'aaaaaaaa-0000-0000-0000-000000000000'
  )) in ('0', 'denied'),
  'another user cannot take over rows in ' || name
) from tests.tables order by name;
select is(
  tests.attempt(format(
    'insert into public.%I select * from jsonb_populate_record(null::public.%I, %L)',
    name, name, rows -> 0
  )),
  'denied',
  'another user cannot insert rows for user A into ' || name
) from tests.before order by name;
select throws_ok(
  $$insert into public.habit_logs (habit_id, log_date, status)
    values ('aaaaaaaa-0000-0000-0000-000000000001', tests.today() - 1, 'done')$$,
  '23503', null, 'a log cannot point at another user''s habit'
);
select throws_ok(
  $$insert into public.habit_schedules (habit_id, effective_from, effective_to, active_days)
    values ('aaaaaaaa-0000-0000-0000-000000000001', tests.today() - 60, tests.today() - 50, 127)$$,
  '23503', null, 'a schedule cannot point at another user''s habit'
);
select throws_ok(
  $$select public.save_habit('Stolen', 'mind', 'morning', 127, 'x',
      p_habit_id => 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  'P0002', null, 'save_habit cannot edit another user''s habit'
);
select throws_ok(
  $$select public.archive_habit('aaaaaaaa-0000-0000-0000-000000000001')$$,
  'P0002', null, 'archive_habit cannot reach another user''s habit'
);
select throws_ok(
  $$select public.restore_habit('aaaaaaaa-0000-0000-0000-000000000001')$$,
  'P0002', null, 'restore_habit cannot reach another user''s habit'
);
select throws_ok(
  $$insert into public.habit_reminders (habit_id, remind_at)
    values ('aaaaaaaa-0000-0000-0000-000000000001', '08:00')$$,
  '23505', null, 'a reminder cannot replace the one of another user''s habit'
);
select throws_ok(
  $$select * from public.claim_due_reminders('x')$$, '42501', null, 'users cannot ask for due reminders'
);
select is_empty(
  $$select * from private.habit_entries(
      tests.today() - 10, tests.today(), null, 'aaaaaaaa-0000-0000-0000-000000000000')$$,
  'asking for the entries of another user gives nothing'
);
select results_eq(
  $$select * from public.get_journey_progress()$$,
  $$values (0, 0, false)$$, 'journey progress does not count another user''s logs'
);
select is_empty(
  $$select * from public.get_habits_for_day(tests.today())$$,
  'day list is empty for a user with no schedules'
);
select is_empty(
  $$select * from public.get_habit_entries(
      tests.today() - 10, tests.today(), 'aaaaaaaa-0000-0000-0000-000000000001')$$,
  'entries of another user''s habit are empty'
);
select results_eq(
  $$select * from public.get_habit_stats('aaaaaaaa-0000-0000-0000-000000000001')$$,
  $$values (0, 0, 0)$$, 'habit numbers do not count another user''s logs'
);
select is(
  (select sum(scheduled + done + easier + quiet)::integer
   from public.get_day_summaries(tests.today() - 10, tests.today())),
  0, 'day summaries do not count another user''s rows'
);
reset role;

-- Visitor who is not signed in
set local role anon;
select is(tests.attempt(format('select * from public.%I', name)), 'denied',
  'visitors cannot read ' || name) from tests.tables order by name;
select is(tests.attempt(format('delete from public.%I', name)), 'denied',
  'visitors cannot delete from ' || name) from tests.tables order by name;
reset role;

select ok(
  not has_function_privilege('anon', p.oid, 'execute'),
  'visitors cannot call ' || p.proname
) from pg_proc p where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
order by p.proname;

-- Only these internal helpers may be called directly by users; the rest run through triggers.
select results_eq(
  $$select p.proname::text collate "default" from pg_proc p
    where p.pronamespace = 'private'::regnamespace
      and has_function_privilege('authenticated', p.oid, 'execute')
    order by 1$$,
  array['habit_entries', 'local_date', 'user_today'],
  'signed-in users can call only the read-only private helpers'
);
select is_empty(
  $$select p.proname from pg_proc p
    where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
      and not coalesce(p.proconfig @> array['search_path=""'], false)$$,
  'every function pins its search_path'
);

select is(tests.rows_of_a(t.name, t.owner_column), b.rows, 'user A''s rows are untouched in ' || t.name)
  from tests.tables t join tests.before b using (name) order by t.name;

select * from finish();
rollback;
