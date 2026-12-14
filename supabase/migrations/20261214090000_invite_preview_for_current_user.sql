-- =============================================================================
-- 8. Clearer invite previews
--
-- Real-world testing showed two confusing cases on the invite page:
--   * the inviter opened their own link (same browser, same login), and
--   * the invite had a typo in the email (samtaylor vs samtaylor2),
-- and in both the page still offered "Join", which then failed.
--
-- The preview now also says whether the invite is for the signed-in user
-- and whether they created it, so the page can explain instead of failing.
-- The email hint shows a little more (first 2 and last character of the
-- name part), enough to spot a typo without revealing the address.
-- =============================================================================

drop function public.get_invite_preview(text);

create function public.get_invite_preview(p_token text)
returns table (
  household_name text,
  invited_by_name text,
  role public.household_role,
  email_hint text,
  expires_at timestamptz,
  status text,
  -- NULL when nobody is signed in.
  is_for_me boolean,
  is_inviter boolean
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
    case
      when char_length(split_part(i.email::text, '@', 1)) <= 3
        then left(i.email::text, 1) || '•••'
      else
        left(i.email::text, 2)
        || repeat('•', char_length(split_part(i.email::text, '@', 1)) - 3)
        || right(split_part(i.email::text, '@', 1), 1)
    end || '@' || split_part(i.email::text, '@', 2),
    i.expires_at,
    case
      when i.revoked_at is not null then 'revoked'
      when i.accepted_at is not null then 'accepted'
      when i.expires_at < now() then 'expired'
      else 'valid'
    end,
    case
      when auth.uid() is null then null
      -- lower() on both sides: citext's case-insensitive "=" is not found
      -- with an empty search_path (see migration 7).
      else lower(i.email::text) = (
        select lower(me.email::text) from public.profiles me where me.id = auth.uid()
      )
    end,
    coalesce(i.invited_by = auth.uid(), false)
  from public.household_invites i
  join public.households h on h.id = i.household_id
  left join public.profiles p on p.id = i.invited_by
  where p_token is not null
    and char_length(p_token) between 32 and 128
    and i.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
$$;

revoke execute on function public.get_invite_preview(text) from public;
grant execute on function public.get_invite_preview(text) to anon, authenticated;
