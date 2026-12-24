begin;
\ir helpers.psql
select no_plan();

create function tests.sign_up(p_id uuid, p_metadata jsonb) returns public.profiles
language plpgsql as $$
declare
  v_profile public.profiles;
begin
  insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
  values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
    'someone.' || left(p_id::text, 8) || '@example.test', p_metadata);
  select * into v_profile from public.profiles where id = p_id;
  return v_profile;
end;
$$;

-- Google sends full_name, name and avatar_url.
select results_eq(
  $$select display_name, avatar_url, timezone from tests.sign_up('11111111-0000-0000-0000-000000000000',
    '{"full_name": " Maya Lin ", "name": "Maya", "avatar_url": "https://example.test/a.png"}')$$,
  $$values ('Maya Lin', 'https://example.test/a.png', null::text)$$,
  'sign-up creates a profile from the Google details'
);
select is(
  (tests.sign_up('22222222-0000-0000-0000-000000000000', '{"full_name": "", "name": "Maya"}')).display_name,
  'Maya', 'falls back to name'
);
select is(
  (tests.sign_up('33333333-0000-0000-0000-000000000000', '{}')).display_name,
  'someone.33333333', 'falls back to the start of the email address'
);
select results_eq(
  $$select char_length(display_name), avatar_url from tests.sign_up('44444444-0000-0000-0000-000000000000',
    jsonb_build_object('full_name', repeat('x', 500), 'avatar_url', 'javascript:alert(1)'))$$,
  $$values (80, null::text)$$,
  'unusable details are cleaned up and never block a sign-up'
);

select tests.login('11111111-0000-0000-0000-000000000000');
select lives_ok($$update public.profiles set timezone = 'Asia/Kolkata'$$, 'a known timezone is accepted');
select lives_ok($$update public.profiles set timezone = 'Asia/Calcutta'$$,
  'the older name some browsers still report is accepted');
select throws_ok($$update public.profiles set timezone = 'Mars/Olympus'$$, '23514', null,
  'an unknown timezone is rejected');
select throws_ok($$update public.profiles set id = gen_random_uuid()$$, '42501', null,
  'a profile id cannot be changed');
select throws_ok($$insert into public.profiles (id) values (gen_random_uuid())$$, '42501', null,
  'profiles cannot be created by hand');
reset role;

select public.save_habit('x', 'mind', 'morning', 127, 'x')
  from tests.login('11111111-0000-0000-0000-000000000000');
reset role;
delete from auth.users where id = '11111111-0000-0000-0000-000000000000';
select is(
  (select count(*) from public.profiles where id = '11111111-0000-0000-0000-000000000000')
  + (select count(*) from public.habits where user_id = '11111111-0000-0000-0000-000000000000')
  + (select count(*) from public.habit_schedules where user_id = '11111111-0000-0000-0000-000000000000'),
  0::bigint, 'deleting the account removes the profile and everything under it'
);

-- "Today" around midnight, daylight saving and the new year
select is(private.local_date('2026-12-23 18:29:59+00', 'Asia/Kolkata'), '2026-12-23', 'Kolkata: one second before midnight');
select is(private.local_date('2026-12-23 18:30:00+00', 'Asia/Kolkata'), '2026-12-24', 'Kolkata: midnight');
select is(private.local_date('2026-12-24 07:59:59+00', 'America/Los_Angeles'), '2026-12-23', 'Los Angeles in winter is UTC-8');
select is(private.local_date('2026-07-24 07:00:00+00', 'America/Los_Angeles'), '2026-07-24', 'Los Angeles in summer is UTC-7');
select is(private.local_date('2026-03-08 09:59:59+00', 'America/Los_Angeles'), '2026-03-08', 'just before clocks go forward');
select is(private.local_date('2026-03-08 10:00:00+00', 'America/Los_Angeles'), '2026-03-08', 'just after clocks go forward');
select is(private.local_date('2026-12-31 12:00:00+00', 'Pacific/Kiritimati'), '2027-01-01', 'new year arrives first at UTC+14');
select is(private.local_date('2026-12-31 23:00:00+00', null), '2026-12-31', 'an unknown timezone counts as UTC');

select * from finish();
rollback;
