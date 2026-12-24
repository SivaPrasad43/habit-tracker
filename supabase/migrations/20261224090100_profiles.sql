-- One profile per auth user, created automatically on sign-up.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  avatar_url text check (avatar_url ~ '^https://' and char_length(avatar_url) <= 2048),
  timezone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.timezone is
  'IANA name, for example Asia/Kolkata. Null until the browser reports it; treated as UTC meanwhile.';

alter table public.profiles enable row level security;

create policy "Users read their own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users update their own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert or delete: the row is created by the trigger below and removed with the account.
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url, timezone) on public.profiles to authenticated;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create function private.check_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown timezone: %', new.timezone using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger profiles_check_timezone
  before insert or update of timezone on public.profiles
  for each row
  when (new.timezone is not null)
  execute function private.check_timezone();

-- Provider metadata is outside our control, so it is cleaned up rather than trusted:
-- a value the profile cannot hold must never block a sign-up.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(new.email, '@', 1),
    ''
  );
  v_avatar text := new.raw_user_meta_data ->> 'avatar_url';
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(v_name, 80),
    case when v_avatar ~ '^https://' and char_length(v_avatar) <= 2048 then v_avatar end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- The single definition of "today" for a user.
create function private.local_date(p_at timestamptz, p_timezone text)
returns date
language sql
stable
set search_path = ''
as $$
  select (p_at at time zone coalesce(p_timezone, 'UTC'))::date;
$$;

create function private.user_today(p_user_id uuid)
returns date
language sql
stable
set search_path = ''
as $$
  select private.local_date(now(), (select timezone from public.profiles where id = p_user_id));
$$;

grant execute on function private.local_date(timestamptz, text) to authenticated;
grant execute on function private.user_today(uuid) to authenticated;
