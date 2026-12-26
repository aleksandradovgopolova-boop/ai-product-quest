-- Run as the migration/database owner against the migrated database in a
-- single SQL session. This intentionally rolls back all fixtures. It requires
-- an existing Supabase auth schema and never uses real user accounts.
begin;

insert into auth.users (id, aud, role, email)
values
  ('0d910000-5c43-4a40-8a1c-000000000001', 'authenticated', 'authenticated', 'cloud-save-fixture-a@example.invalid'),
  ('0d910000-5c43-4a40-8a1c-000000000002', 'authenticated', 'authenticated', 'cloud-save-fixture-b@example.invalid');
-- Simulate data that could have existed before the game ID allowlist. Trusted
-- migration-owner fixtures only: ordinary callers cannot insert this row.
insert into public.game_saves (user_id, game_id, revision, campaign, project)
values ('0d910000-5c43-4a40-8a1c-000000000001', 'legacy-unsupported', 1,
        '{"step":9}', '{"title":"Legacy export"}');

do $$
begin
  if pg_catalog.has_table_privilege('anon', 'public.profiles', 'SELECT')
    or pg_catalog.has_table_privilege('anon', 'public.game_saves', 'SELECT')
    or pg_catalog.has_function_privilege('anon', 'public.save_game(text,integer,jsonb,jsonb)', 'EXECUTE')
    or pg_catalog.has_function_privilege('anon', 'game_private.save_game(text,integer,jsonb,jsonb)', 'EXECUTE')
    or pg_catalog.has_schema_privilege('anon', 'game_private', 'USAGE')
  then
    raise exception 'anon access must be revoked';
  end if;

  if not pg_catalog.has_function_privilege('authenticated', 'game_private.save_game(text,integer,jsonb,jsonb)', 'EXECUTE')
    or not pg_catalog.has_schema_privilege('authenticated', 'game_private', 'USAGE')
    or not pg_catalog.has_table_privilege('authenticated', 'public.game_saves', 'SELECT')
    or pg_catalog.has_any_column_privilege('authenticated', 'public.game_saves', 'INSERT,UPDATE')
    or pg_catalog.has_table_privilege('authenticated', 'public.game_saves', 'DELETE,TRUNCATE')
    or pg_catalog.has_column_privilege('authenticated', 'public.profiles', 'created_at', 'INSERT,UPDATE')
    or pg_catalog.has_column_privilege('authenticated', 'public.profiles', 'updated_at', 'INSERT,UPDATE')
    or pg_catalog.has_table_privilege('authenticated', 'public.profiles', 'DELETE,TRUNCATE')
    or not pg_catalog.has_function_privilege('authenticated', 'public.save_game(text,integer,jsonb,jsonb)', 'EXECUTE')
  then
    raise exception 'unexpected authenticated privileges';
  end if;
end;
$$;

-- A valid database role without a JWT subject must not reach an anonymous save.
set local role authenticated;
select pg_catalog.set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select pg_catalog.set_config('request.jwt.claim.sub', '', true);
do $$
begin
  begin
    perform public.save_game('product-engineering', 0, '{}', '{}');
    raise exception 'JWT-less save unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

-- Account A: first write, explicit owner profile upsert, and revision checks.
select pg_catalog.set_config('request.jwt.claims', '{"sub":"0d910000-5c43-4a40-8a1c-000000000001","role":"authenticated","is_anonymous":false}', true);
select pg_catalog.set_config('request.jwt.claim.sub', '0d910000-5c43-4a40-8a1c-000000000001', true);
do $$
declare
  v_row public.game_saves;
  v_profile public.profiles;
  v_initial_timestamp timestamptz;
  v_case record;
begin
  insert into public.profiles (user_id, display_name, locale)
  values (auth.uid(), 'Fixture A', 'ru')
  returning * into strict v_profile;
  v_initial_timestamp := v_profile.created_at;

  insert into public.profiles (user_id, display_name, locale)
  values (auth.uid(), 'Fixture A updated', 'en')
  on conflict (user_id) do update
  set user_id = excluded.user_id, display_name = excluded.display_name, locale = excluded.locale
  returning * into strict v_profile;
  if v_profile.locale <> 'en' or v_profile.display_name <> 'Fixture A updated'
    or v_profile.created_at <> v_initial_timestamp
    or v_profile.updated_at < v_initial_timestamp
  then
    raise exception 'profile upsert or timestamps incorrect';
  end if;

  begin
    insert into public.profiles (user_id, display_name, locale)
      values ('0d910000-5c43-4a40-8a1c-000000000002', 'Spoof', 'en');
    raise exception 'foreign profile insert unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;

  begin
    update public.profiles set user_id = '0d910000-5c43-4a40-8a1c-000000000002' where user_id = auth.uid();
    raise exception 'profile owner reassignment unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform public.save_game('product-engineering', 1, '{}', '{}');
    raise exception 'missing registered row accepted positive revision';
  exception when sqlstate '40001' then
    if sqlerrm <> 'cloud_save_revision_conflict' then raise; end if;
  end;

  select * into strict v_row from public.save_game('product-engineering', 0, '{"step":1}', '{"title":"A"}');
  if v_row.revision <> 1 or v_row.user_id <> auth.uid() or v_row.game_id <> 'product-engineering'
    or v_row.campaign <> '{"step":1}'::jsonb or v_row.project <> '{"title":"A"}'::jsonb
  then
    raise exception 'first save data incorrect';
  end if;

  select * into strict v_row from public.save_game('product-engineering', 1, '{"step":2}', '{"title":"A v2"}');
  if v_row.revision <> 2 or v_row.campaign <> '{"step":2}'::jsonb or v_row.project <> '{"title":"A v2"}'::jsonb then
    raise exception 'second save data incorrect';
  end if;

  begin
    perform public.save_game('product-engineering', 1, '{"stale":true}', '{"stale":true}');
    raise exception 'stale revision unexpectedly succeeded';
  exception when sqlstate '40001' then
    if sqlerrm <> 'cloud_save_revision_conflict' then raise; end if;
  end;
  begin
    perform public.save_game('product-engineering', 0, '{}', '{}');
    raise exception 'existing row accepted first-write revision';
  exception when sqlstate '40001' then
    if sqlerrm <> 'cloud_save_revision_conflict' then raise; end if;
  end;
  select * into strict v_row from public.game_saves where game_id = 'product-engineering';
  if v_row.revision <> 2 or v_row.campaign <> '{"step":2}'::jsonb or v_row.project <> '{"title":"A v2"}'::jsonb then
    raise exception 'failed save modified persisted data';
  end if;

  -- Only one campaign is registered; do not authorize a synthetic second
  -- campaign just to test storage. Instead, verify unknown IDs cannot be
  -- created or updated and the previous unsupported row remains unchanged.
  for v_case in
    select * from (values
      ('another-game', 0),
      ('buildworld', 0),
      ('missing-game', 1),
      ('legacy-unsupported', 0),
      ('legacy-unsupported', 1),
      (null::text, 0),
      ('PRODUCT-ENGINEERING', 0),
      ('product-engineering ', 0)
    ) as cases (game_id, expected_revision)
  loop
    begin
      perform public.save_game(v_case.game_id, v_case.expected_revision, '{}', '{}');
      raise exception 'unregistered game unexpectedly accepted: %', v_case.game_id;
    exception when invalid_parameter_value then
      if sqlerrm <> 'invalid_cloud_save' then raise; end if;
    end;
    -- The private implementation is executable by authenticated as part of
    -- the public SECURITY INVOKER wrapper. It must enforce the same gate.
    begin
      perform game_private.save_game(v_case.game_id, v_case.expected_revision, '{}', '{}');
      raise exception 'private function accepted unregistered game: %', v_case.game_id;
    exception when invalid_parameter_value then
      if sqlerrm <> 'invalid_cloud_save' then raise; end if;
    end;
  end loop;

  select * into strict v_row from public.game_saves where game_id = 'legacy-unsupported';
  if v_row.revision <> 1 or v_row.campaign <> '{"step":9}'::jsonb
    or v_row.project <> '{"title":"Legacy export"}'::jsonb
    or (select count(*) from public.game_saves) <> 2
  then
    raise exception 'legacy row or game isolation modified';
  end if;

  begin
    insert into public.game_saves (user_id, game_id, revision, campaign, project)
    values (auth.uid(), 'direct-write', 1, '{}', '{}');
    raise exception 'direct insert unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.game_saves set project = '{}' where game_id = 'product-engineering';
    raise exception 'direct update unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;
  begin
    delete from public.game_saves where game_id = 'product-engineering';
    raise exception 'direct delete unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;

  for v_case in
    select * from (values
      ('', 0, '{}'::jsonb, '{}'::jsonb),
      ('BAD', 0, '{}'::jsonb, '{}'::jsonb),
      ('product-engineering', null::integer, '{}'::jsonb, '{}'::jsonb),
      ('product-engineering', -1, '{}'::jsonb, '{}'::jsonb),
      ('product-engineering', 2147483647, '{}'::jsonb, '{}'::jsonb),
      ('product-engineering', 0, null::jsonb, '{}'::jsonb),
      ('product-engineering', 0, '[]'::jsonb, '{}'::jsonb),
      ('product-engineering', 0, '{}'::jsonb, 'null'::jsonb),
      ('product-engineering', 0, pg_catalog.jsonb_build_object('x', pg_catalog.repeat('a', 131073)), '{}'::jsonb),
      ('product-engineering', 0, '{}'::jsonb, pg_catalog.jsonb_build_object('x', pg_catalog.repeat('a', 262145)))
    ) as cases (game_id, expected_revision, campaign, project)
  loop
    begin
      perform public.save_game(v_case.game_id, v_case.expected_revision, v_case.campaign, v_case.project);
      raise exception 'invalid input unexpectedly succeeded: %', v_case.game_id;
    exception when invalid_parameter_value then
      if sqlerrm <> 'invalid_cloud_save' then raise; end if;
    end;
  end loop;
end;
$$;

-- Account B cannot view A, can save the same game independently, and cannot
-- use A's optimistic revision to edit their row.
select pg_catalog.set_config('request.jwt.claims', '{"sub":"0d910000-5c43-4a40-8a1c-000000000002","role":"authenticated","is_anonymous":false}', true);
select pg_catalog.set_config('request.jwt.claim.sub', '0d910000-5c43-4a40-8a1c-000000000002', true);
do $$
declare
  v_row public.game_saves;
begin
  if exists (select 1 from public.profiles) or exists (select 1 from public.game_saves) then
    raise exception 'cross-account data visible';
  end if;

  update public.profiles set display_name = 'Tampered' where user_id =
    '0d910000-5c43-4a40-8a1c-000000000001';
  if found then
    raise exception 'cross-account profile update unexpectedly succeeded';
  end if;

  begin
    perform public.save_game('product-engineering', 2, '{}', '{}');
    raise exception 'cross-account revision unexpectedly succeeded';
  exception when sqlstate '40001' then
    null;
  end;

  insert into public.profiles (user_id, display_name, locale)
  values (auth.uid(), 'Fixture B', 'ru');

  select * into strict v_row from public.save_game('product-engineering', 0, '{"step":10}', '{"title":"B"}');
  if v_row.user_id <> auth.uid() or v_row.revision <> 1 or (select count(*) from public.game_saves) <> 1
    or (select count(*) from public.profiles) <> 1
  then
    raise exception 'independent account save/profile incorrect';
  end if;
end;
$$;

reset role;
set local role anon;
select pg_catalog.set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_catalog.set_config('request.jwt.claim.sub', '', true);
do $$
begin
  begin
    perform 1 from public.game_saves;
    raise exception 'anonymous read unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.save_game('product-engineering', 0, '{}', '{}');
    raise exception 'anonymous RPC unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;
do $$
begin
  if (select count(*) from public.game_saves where user_id in (
    '0d910000-5c43-4a40-8a1c-000000000001', '0d910000-5c43-4a40-8a1c-000000000002'
  )) <> 3 or not exists (
    select 1 from public.game_saves
    where user_id = '0d910000-5c43-4a40-8a1c-000000000001' and game_id = 'product-engineering'
      and revision = 2 and campaign = '{"step":2}'::jsonb and project = '{"title":"A v2"}'::jsonb
  ) then
    raise exception 'persisted rows not isolated';
  end if;
  if not exists (
    select 1 from public.profiles where user_id = '0d910000-5c43-4a40-8a1c-000000000001'
      and display_name = 'Fixture A updated'
  ) then
    raise exception 'account A profile was changed by account B';
  end if;
end;
$$;

-- Optional cleanup behavior is tested while still in the rollback-only fixture.
delete from auth.users where id = '0d910000-5c43-4a40-8a1c-000000000002';
do $$
begin
  if exists (select 1 from public.profiles where user_id = '0d910000-5c43-4a40-8a1c-000000000002')
    or exists (select 1 from public.game_saves where user_id = '0d910000-5c43-4a40-8a1c-000000000002')
  then
    raise exception 'account deletion did not cascade';
  end if;
end;
$$;

select 'personal_cloud_save and registered game checks passed (fixtures rolled back)' as result;
rollback;
