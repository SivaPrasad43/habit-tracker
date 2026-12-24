begin;
\ir helpers.psql
select no_plan();

-- A user with one daily habit and p_days active days ending today, one quiet day between each.
create function tests.user_with_active_days(p_id uuid, p_days integer) returns void
language plpgsql as $$
begin
  perform tests.create_user(p_id);
  insert into public.habits (id, user_id, name, category, day_window, target_label)
    values (p_id, p_id, 'Habit', 'mind', 'morning', 'x');
  insert into public.habit_logs (habit_id, user_id, log_date, status)
    select p_id, p_id, tests.today() - 2 * n, 'done' from generate_series(0, p_days - 1) n;
end;
$$;

create function tests.badges(p_id uuid) returns text[]
language sql as $$
  select coalesce(array_agg(badge_key::text order by badge_key), '{}')
  from public.user_badges where user_id = p_id
$$;

select tests.user_with_active_days('00000000-0000-0000-0000-0000000000a0', 0);
select tests.user_with_active_days('00000000-0000-0000-0000-0000000000a6', 6);
select tests.user_with_active_days('00000000-0000-0000-0000-0000000000a7', 7);
select tests.user_with_active_days('00000000-0000-0000-0000-000000000a24', 24);
select tests.user_with_active_days('00000000-0000-0000-0000-000000000a60', 60);

select is((select count(*) from public.journeys where user_id = '00000000-0000-0000-0000-0000000000a0'), 0::bigint,
  'no log, no journey');
select is(tests.badges('00000000-0000-0000-0000-0000000000a6'), '{}', '6 active days: no badge yet');
select is(tests.badges('00000000-0000-0000-0000-0000000000a7'), '{seven_day_fire}', '7 active days, quiet days between them do not matter');
select is(tests.badges('00000000-0000-0000-0000-000000000a24'), '{seven_day_fire,twenty_one_day_save}', '24 active days');
select is(tests.badges('00000000-0000-0000-0000-000000000a60'),
  '{seven_day_fire,twenty_one_day_save,thirty_day_hero,sixty_day_peak}', '60 active days');
select results_eq(
  $$select badge_key::text, earned_on from public.user_badges
    where user_id = '00000000-0000-0000-0000-000000000a24' order by badge_key$$,
  $$values ('seven_day_fire', tests.today() - 34), ('twenty_one_day_save', tests.today() - 6)$$,
  'badges carry the day they were reached'
);
select results_eq(
  $$select started_on, completed_on from public.journeys where user_id = '00000000-0000-0000-0000-0000000000a7'$$,
  $$values (tests.today() - 12, null::date)$$, 'the journey starts at the first log and stays open'
);
select results_eq(
  $$select started_on, completed_on from public.journeys where user_id = '00000000-0000-0000-0000-000000000a60'$$,
  $$values (tests.today() - 118, tests.today())$$, 'the 60th active day completes the journey'
);

-- Progress, as each user sees it
create function tests.progress(p_id uuid) returns text
language plpgsql as $$
declare
  v_progress text;
begin
  perform tests.login(p_id);
  select concat_ws(' ', active_days, journey_days, is_complete) into v_progress
  from public.get_journey_progress();
  perform set_config('role', 'postgres', true);
  return v_progress;
end;
$$;
select is(tests.progress('00000000-0000-0000-0000-0000000000a0'), '0 0 f', 'progress before the first log');
select is(tests.progress('00000000-0000-0000-0000-000000000a24'), '24 24 f', 'progress on day 24');
select is(tests.progress('00000000-0000-0000-0000-000000000a60'), '60 60 t', 'progress when the journey is complete');

-- One at a time, through the API role
select tests.login('00000000-0000-0000-0000-0000000000a6');
insert into public.habit_logs (habit_id, log_date, status)
  values ('00000000-0000-0000-0000-0000000000a6', tests.today() - 30, 'easier');
select results_eq(
  $$select started_on from public.journeys$$, $$values (tests.today() - 30)$$,
  'filling in an earlier day moves the start back'
);
select is(tests.badges('00000000-0000-0000-0000-0000000000a6'), '{seven_day_fire}', 'an easier log counts as an active day');
delete from public.habit_logs where log_date = tests.today() - 30;
select is(tests.badges('00000000-0000-0000-0000-0000000000a6'), '{seven_day_fire}', 'a badge stays earned');

insert into public.easier_days (day) values (tests.today());
select is(tests.badges('00000000-0000-0000-0000-0000000000a6'), '{seven_day_fire,easier_grace}', 'the first easier day earns its badge');

insert into public.travel_periods (start_date, end_date) values (tests.today() - 5, tests.today() - 3);
insert into public.habit_logs (habit_id, log_date, status)
  values ('00000000-0000-0000-0000-0000000000a6', tests.today() - 3, 'done');
select is(tests.badges('00000000-0000-0000-0000-0000000000a6'), '{seven_day_fire,easier_grace}', 'a log during the trip does not complete it');
insert into public.habit_logs (habit_id, log_date, status)
  values ('00000000-0000-0000-0000-0000000000a6', tests.today() - 1, 'done');
select is(tests.badges('00000000-0000-0000-0000-0000000000a6'), '{seven_day_fire,easier_grace,travel_pro}', 'the first log after the trip does');

select throws_ok($$insert into public.user_badges values ('00000000-0000-0000-0000-0000000000a6', 'sixty_day_peak', tests.today())$$,
  '42501', null, 'users cannot give themselves a badge');
select throws_ok($$update public.journeys set started_on = '2020-01-01'$$, '42501', null, 'users cannot edit their journey');
reset role;

-- After finishing
delete from public.habit_logs where user_id = '00000000-0000-0000-0000-000000000a60' and log_date = tests.today();
insert into public.habit_logs (habit_id, user_id, log_date, status)
  values ('00000000-0000-0000-0000-000000000a60', '00000000-0000-0000-0000-000000000a60', tests.today(), 'done');
select is((select count(*) from public.journeys where user_id = '00000000-0000-0000-0000-000000000a60'), 1::bigint,
  'logging after day 60 does not start a new journey');

-- History from before the journey counts as active days, but not towards the journey
alter table public.habit_logs disable trigger habit_logs_record_progress;
insert into public.habit_logs (habit_id, user_id, log_date, status)
  select '00000000-0000-0000-0000-0000000000a7', '00000000-0000-0000-0000-0000000000a7', tests.today() - 100 - n, 'done'
  from generate_series(1, 3) n;
alter table public.habit_logs enable trigger habit_logs_record_progress;
select is(tests.progress('00000000-0000-0000-0000-0000000000a7'), '10 7 f', 'the journey counts only its own days');

select * from finish();
rollback;
