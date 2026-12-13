-- =============================================================================
-- 7. Household functions (called from the app with supabase.rpc)
--
-- These actions touch several rows that must change together, or need a
-- check that plain RLS cannot express (for example "the email on the invite
-- must match the signed-in user"). Each one:
--   * runs as SECURITY DEFINER with an empty search_path,
--   * checks auth.uid() and the caller's role itself, first,
--   * raises a short error code the app turns into a friendly message.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- create_household: new household + owner membership + "you" person
-- ---------------------------------------------------------------------------
create function public.create_household(p_name text, p_base_currency text default 'GBP')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(p_name);
  v_household_id uuid;
  v_display_name text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if v_name is null or char_length(v_name) not between 1 and 60 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;

  -- Simple abuse limit.
  if (
    select count(*) from public.household_members
    where user_id = v_uid and role = 'owner'
  ) >= 10 then
    raise exception 'household_limit_reached' using errcode = 'P0001';
  end if;

  insert into public.households (name, base_currency, created_by)
  values (v_name, upper(coalesce(p_base_currency, 'GBP')), v_uid)
  returning id into v_household_id;

  insert into public.household_members (household_id, user_id, role)
  values (v_household_id, v_uid, 'owner');

  select coalesce(p.full_name, split_part(p.email::text, '@', 1))
  into v_display_name
  from public.profiles p
  where p.id = v_uid;

  insert into public.people (household_id, user_id, display_name, relationship, created_by)
  values (v_household_id, v_uid, v_display_name, 'Me', v_uid);

  update public.profiles set active_household_id = v_household_id where id = v_uid;

  return v_household_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- get_invite_preview: what the invite page shows before accepting.
-- Anyone holding the secret token may see it (they may not have an account
-- yet). The invited email is partly hidden.
-- ---------------------------------------------------------------------------
create function public.get_invite_preview(p_token text)
returns table (
  household_name text,
  invited_by_name text,
  role public.household_role,
  email_hint text,
  expires_at timestamptz,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    h.name,
    coalesce(p.full_name, 'A household member'),
    i.role,
    left(i.email::text, 1) || '***@' || split_part(i.email::text, '@', 2),
    i.expires_at,
    case
      when i.revoked_at is not null then 'revoked'
      when i.accepted_at is not null then 'accepted'
      when i.expires_at < now() then 'expired'
      else 'valid'
    end
  from public.household_invites i
  join public.households h on h.id = i.household_id
  left join public.profiles p on p.id = i.invited_by
  where p_token is not null
    and char_length(p_token) between 32 and 128
    and i.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
$$;

-- ---------------------------------------------------------------------------
-- accept_invite: join a household with the role on the invite
-- ---------------------------------------------------------------------------
create function public.accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.household_invites%rowtype;
  v_profile public.profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_token is null or char_length(p_token) not between 32 and 128 then
    raise exception 'invite_invalid' using errcode = 'P0001';
  end if;

  -- FOR UPDATE locks the invite so two tabs cannot accept it at once.
  select * into v_invite
  from public.household_invites
  where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  for update;

  if not found or v_invite.revoked_at is not null or v_invite.accepted_at is not null then
    raise exception 'invite_invalid' using errcode = 'P0001';
  end if;

  if v_invite.expires_at < now() then
    raise exception 'invite_expired' using errcode = 'P0001';
  end if;

  select * into v_profile from public.profiles where id = v_uid;

  -- A leaked link is useless to anyone signed in with a different email.
  -- Compare with lower(): with an empty search_path the case-insensitive
  -- citext "=" operator (schema "extensions") is not found, and Postgres
  -- silently falls back to case-sensitive text comparison.
  if lower(v_profile.email::text) is distinct from lower(v_invite.email::text) then
    raise exception 'invite_email_mismatch' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.household_members
    where household_id = v_invite.household_id and user_id = v_uid
  ) then
    raise exception 'already_member' using errcode = 'P0001';
  end if;

  insert into public.household_members (household_id, user_id, role)
  values (v_invite.household_id, v_uid, v_invite.role);

  insert into public.people (household_id, user_id, display_name, created_by)
  values (
    v_invite.household_id,
    v_uid,
    coalesce(v_profile.full_name, split_part(v_profile.email::text, '@', 1)),
    v_uid
  )
  on conflict (household_id, user_id) do nothing;

  update public.household_invites
  set accepted_at = now(), accepted_by = v_uid
  where id = v_invite.id;

  update public.profiles set active_household_id = v_invite.household_id where id = v_uid;

  return v_invite.household_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- change_member_role: owner only; ownership moves via transfer_ownership
-- ---------------------------------------------------------------------------
create function public.change_member_role(
  p_household_id uuid,
  p_user_id uuid,
  p_role public.household_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if private.role_in(p_household_id) is distinct from 'owner' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_role = 'owner' then
    raise exception 'use_transfer_ownership' using errcode = 'P0001';
  end if;

  if p_user_id = v_uid then
    raise exception 'cannot_change_own_role' using errcode = 'P0001';
  end if;

  update public.household_members
  set role = p_role
  where household_id = p_household_id and user_id = p_user_id;

  if not found then
    raise exception 'member_not_found' using errcode = 'P0001';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- transfer_ownership: the owner hands over and becomes an admin
-- ---------------------------------------------------------------------------
create function public.transfer_ownership(p_household_id uuid, p_new_owner_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if private.role_in(p_household_id) is distinct from 'owner' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_new_owner_id = v_uid then
    raise exception 'already_owner' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.household_members
    where household_id = p_household_id and user_id = p_new_owner_id
  ) then
    raise exception 'member_not_found' using errcode = 'P0001';
  end if;

  -- Demote first: the "one owner" unique index is checked after each statement.
  update public.household_members set role = 'admin'
  where household_id = p_household_id and user_id = v_uid;

  update public.household_members set role = 'owner'
  where household_id = p_household_id and user_id = p_new_owner_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what. Supabase lets anon and authenticated execute new
-- public functions by default, so take that away and grant explicitly.
-- ---------------------------------------------------------------------------
revoke execute on function public.create_household(text, text) from public, anon;
revoke execute on function public.get_invite_preview(text) from public;
revoke execute on function public.accept_invite(text) from public, anon;
revoke execute on function public.change_member_role(uuid, uuid, public.household_role) from public, anon;
revoke execute on function public.transfer_ownership(uuid, uuid) from public, anon;

grant execute on function public.create_household(text, text) to authenticated;
grant execute on function public.get_invite_preview(text) to anon, authenticated;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.change_member_role(uuid, uuid, public.household_role) to authenticated;
grant execute on function public.transfer_ownership(uuid, uuid) to authenticated;
