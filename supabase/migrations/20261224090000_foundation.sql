-- Shared building blocks: extensions, enums, the private schema and safe default privileges.

create extension if not exists btree_gist with schema extensions;

-- Supabase grants every new public table and function to the API roles by default.
-- Turn that off so each migration has to state exactly what it exposes.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
alter default privileges for role postgres
  revoke execute on functions from public;

-- Internal helpers live here. The schema is not exposed by the API.
create schema if not exists private;
grant usage on schema private to authenticated;

create type public.habit_category as enum ('health', 'mind', 'focus', 'body');
create type public.day_window as enum ('morning', 'evening');
create type public.log_status as enum ('done', 'easier');
create type public.badge_key as enum (
  'seven_day_fire',
  'twenty_one_day_save',
  'easier_grace',
  'thirty_day_hero',
  'travel_pro',
  'sixty_day_peak'
);

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
