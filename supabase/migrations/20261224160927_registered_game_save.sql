-- Restrict owner-scoped writes to authored, stable game IDs. The display brand,
-- locale, and guest storage namespace are intentionally NOT database IDs.
-- Existing unsupported rows (if any) are preserved and retain owner-only read
-- access for inspection/export, but cannot be created or updated through the
-- RPC. Do not rename or delete them implicitly.
-- Extend this allowlist only in a future migration for another real campaign.
-- Replace the private implementation, not the exposed invoker wrapper: the
-- authenticated role also has EXECUTE on this function, so checking only the
-- public wrapper would leave an authorization bypass.
-- CREATE OR REPLACE preserves ownership; reassert its original narrow grant.

create or replace function game_private.save_game(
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

  if p_game_id is distinct from 'product-engineering'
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
