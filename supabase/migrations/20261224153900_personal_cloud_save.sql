-- Personal accounts only. Cloud saves are user-controlled learning records,
-- not trusted XP, certificate, entitlement, or team membership data.
-- The game_private schema must remain outside the exposed Data API schemas.
create schema game_private;
revoke all on schema game_private from public, anon, authenticated;
grant usage on schema game_private to authenticated;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  locale text not null default 'ru' check (locale in ('ru', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.game_saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null check (game_id ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  revision integer not null check (revision > 0),
  campaign jsonb not null check (
    jsonb_typeof(campaign) = 'object' and octet_length(campaign::text) <= 131072
  ),
  project jsonb not null check (
    jsonb_typeof(project) = 'object' and octet_length(project::text) <= 262144
  ),
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

alter table public.profiles enable row level security;
alter table public.game_saves enable row level security;

revoke all on table public.profiles, public.game_saves from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (user_id, display_name, locale) on public.profiles to authenticated;
-- PostgREST's upsert includes the PK in its update list. Both policy checks
-- below enforce that user_id cannot be changed to a different user.
grant update (user_id, display_name, locale) on public.profiles to authenticated;
grant select on table public.game_saves to authenticated;

create policy profiles_read_own on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy saves_read_own on public.game_saves
  for select to authenticated using ((select auth.uid()) = user_id);

create function game_private.touch_profile()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end;
$$;

revoke all on function game_private.touch_profile() from public, anon, authenticated;

create trigger touch_profile
  before update on public.profiles
  for each row execute function game_private.touch_profile();

-- Only this function writes game_saves. Revision matching and changes happen
-- in one SQL statement, so concurrent requests cannot overwrite one another.
-- The owner of this function must own the table (or bypass RLS); the function
-- derives ownership from the JWT, never from a caller-provided user ID.
create function game_private.save_game(
  p_game_id text,
  p_expected_revision integer,
  p_campaign jsonb,
  p_project jsonb
)
returns setof public.game_saves
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_saved public.game_saves;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication_required';
  end if;

  if p_game_id is null or p_game_id !~ '^[a-z0-9][a-z0-9-]{0,63}$'
    or p_expected_revision is null or p_expected_revision < 0
    or p_expected_revision >= 2147483647
    or p_campaign is null or pg_catalog.jsonb_typeof(p_campaign) <> 'object'
    or pg_catalog.octet_length(p_campaign::text) > 131072
    or p_project is null or pg_catalog.jsonb_typeof(p_project) <> 'object'
    or pg_catalog.octet_length(p_project::text) > 262144
  then
    raise exception using errcode = '22023', message = 'invalid_cloud_save';
  end if;

  if p_expected_revision = 0 then
    insert into public.game_saves as s
      (user_id, game_id, revision, campaign, project)
    values (v_user_id, p_game_id, 1, p_campaign, p_project)
    on conflict (user_id, game_id) do nothing
    returning s.* into v_saved;
  else
    update public.game_saves as s
    set revision = s.revision + 1,
        campaign = p_campaign,
        project = p_project,
        updated_at = pg_catalog.clock_timestamp()
    where s.user_id = v_user_id and s.game_id = p_game_id
      and s.revision = p_expected_revision
    returning s.* into v_saved;
  end if;

  if not found then
    raise exception using errcode = '40001', message = 'cloud_save_revision_conflict';
  end if;

  return next v_saved;
end;
$$;

revoke all on function game_private.save_game(text, integer, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function game_private.save_game(text, integer, jsonb, jsonb)
  to authenticated;

-- PostgREST entrypoint. SECURITY INVOKER in the exposed schema; narrowly
-- granted SECURITY DEFINER implementation stays in the private schema.
create function public.save_game(
  p_game_id text,
  p_expected_revision integer,
  p_campaign jsonb,
  p_project jsonb
)
returns setof public.game_saves
language sql
security invoker
set search_path = ''
as $$
  select * from game_private.save_game(
    p_game_id, p_expected_revision, p_campaign, p_project
  );
$$;

revoke all on function public.save_game(text, integer, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_game(text, integer, jsonb, jsonb)
  to authenticated;
