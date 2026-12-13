-- =============================================================================
-- 3. RLS helper functions and table privileges
--
-- Security has two layers:
--   1. GRANTs decide which columns a role may touch at all.
--   2. RLS policies (next migration) decide which ROWS it may touch.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helper functions
--
-- SECURITY DEFINER: they run with the owner's rights, so they can read
-- household_members without triggering its own RLS policy. Reading that table
-- from inside its own policy would otherwise recurse forever.
--
-- set search_path = '': every name is schema qualified, so nobody can trick
-- the function by creating a look-alike table in another schema.
-- ---------------------------------------------------------------------------

-- Households the current user belongs to with at least `min_role`.
-- Policies call it as `household_id in (select private.my_households())`.
-- The sub-select makes Postgres run it ONCE per query, not once per row.
create function private.my_households(min_role public.household_role default 'viewer')
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select hm.household_id
  from public.household_members hm
  where hm.user_id = (select auth.uid())
    and hm.role >= min_role;
$$;

-- Everyone who shares at least one household with the current user
-- (including the user). Used so members can see each other's names.
create function private.co_member_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct other.user_id
  from public.household_members mine
  join public.household_members other on other.household_id = mine.household_id
  where mine.user_id = (select auth.uid());
$$;

-- The current user's role in one household, or NULL if not a member.
create function private.role_in(target_household uuid)
returns public.household_role
language sql
stable
security definer
set search_path = ''
as $$
  select hm.role
  from public.household_members hm
  where hm.household_id = target_household
    and hm.user_id = (select auth.uid());
$$;

-- For storage paths shaped "<household_id>/<document_id>/<file_id>.<ext>":
-- returns the household id, or NULL if the path has any other shape.
-- (Casting a malformed string to uuid would raise an error instead.)
create function private.storage_path_household(object_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when object_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'
    then split_part(object_name, '/', 1)::uuid
  end;
$$;

create function private.storage_path_document(object_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when private.storage_path_household(object_name) is not null
    then split_part(object_name, '/', 2)::uuid
  end;
$$;

grant execute on function private.my_households(public.household_role) to authenticated;
grant execute on function private.co_member_ids() to authenticated;
grant execute on function private.role_in(uuid) to authenticated;
grant execute on function private.storage_path_household(text) to authenticated;
grant execute on function private.storage_path_document(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges
--
-- Supabase grants ALL on new public tables to anon and authenticated.
-- We start from nothing and grant only what the app needs. Column lists
-- stop clients from writing columns that only the server should set
-- (ids, household_id on update, created_by, timestamps, linked user_id ...).
-- NOTE: future migrations must add explicit grants for new tables too.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

-- profiles: email comes from auth.users; users edit only these fields.
grant select on public.profiles to authenticated;
grant update (full_name, timezone, active_household_id) on public.profiles to authenticated;

-- households: created through create_household() (needs two inserts at once).
grant select, delete on public.households to authenticated;
grant update (name, base_currency) on public.households to authenticated;

-- household_members: added by RPCs (accept invite), roles changed by RPCs.
grant select, delete on public.household_members to authenticated;

-- people: user_id (linking an account) is only set by trusted functions.
grant select, delete on public.people to authenticated;
grant insert (household_id, display_name, relationship, color) on public.people to authenticated;
grant update (display_name, relationship, color) on public.people to authenticated;

grant select, delete on public.documents to authenticated;
grant insert (
  household_id, person_id, type, title, number_last4, issuing_country,
  issue_date, expiry_date, notes, reminders_enabled
) on public.documents to authenticated;
grant update (
  person_id, type, title, number_last4, issuing_country,
  issue_date, expiry_date, notes, reminders_enabled
) on public.documents to authenticated;

-- document_files: no updates; replace a photo by deleting and re-adding.
grant select, delete on public.document_files to authenticated;
grant insert (id, document_id, household_id, storage_path, side, mime_type, size_bytes)
  on public.document_files to authenticated;

grant select, delete on public.subscriptions to authenticated;
grant insert (
  household_id, person_id, name, amount_minor, currency, billing_cycle,
  next_renewal_date, category, payment_method_label, is_active,
  reminders_enabled, notes
) on public.subscriptions to authenticated;
grant update (
  person_id, name, amount_minor, currency, billing_cycle, next_renewal_date,
  category, payment_method_label, is_active, reminders_enabled, notes
) on public.subscriptions to authenticated;

grant select on public.reminder_settings to authenticated;
grant insert (user_id, email_enabled, document_offsets, subscription_offsets)
  on public.reminder_settings to authenticated;
grant update (email_enabled, document_offsets, subscription_offsets)
  on public.reminder_settings to authenticated;

-- reminder_log: written only by the cron job (service role).
grant select on public.reminder_log to authenticated;

-- household_invites: revoking sets revoked_at; accepting goes through an RPC.
grant select, delete on public.household_invites to authenticated;
grant insert (household_id, email, role, token_hash) on public.household_invites to authenticated;
grant update (revoked_at) on public.household_invites to authenticated;

-- ---------------------------------------------------------------------------
-- Turn on Row Level Security everywhere. With RLS on and no matching
-- policy, a role sees and changes nothing ("deny by default").
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.people enable row level security;
alter table public.documents enable row level security;
alter table public.document_files enable row level security;
alter table public.subscriptions enable row level security;
alter table public.reminder_settings enable row level security;
alter table public.reminder_log enable row level security;
alter table public.household_invites enable row level security;
