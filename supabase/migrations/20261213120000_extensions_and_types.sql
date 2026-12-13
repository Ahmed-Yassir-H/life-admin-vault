-- =============================================================================
-- 1. Extensions, schemas, enum types and shared trigger functions
-- =============================================================================

-- Case-insensitive text for email addresses (Sam@x.com = sam@x.com).
create extension if not exists citext with schema extensions;

-- The "private" schema holds helper functions used by RLS policies and
-- triggers. It is NOT exposed through the Supabase API (only "public" is),
-- so nobody can call these functions directly over HTTP.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Postgres lets everyone (PUBLIC) execute new functions by default.
-- Turn that off for this schema; we grant execute one function at a time.
alter default privileges in schema private revoke execute on functions from public;

-- ---------------------------------------------------------------------------
-- Enum types
-- ---------------------------------------------------------------------------

-- Declared from least to most powerful, so roles can be compared with >=
-- (for example: role >= 'member' means member, admin or owner).
create type public.household_role as enum ('viewer', 'member', 'admin', 'owner');

create type public.document_type as enum (
  'passport',
  'national_id',
  'driving_licence',
  'residence_permit',
  'visa',
  'birth_certificate',
  'health_card',
  'insurance_policy',
  'warranty',
  'vehicle_tax',
  'vehicle_mot',
  'other'
);

create type public.billing_cycle as enum ('weekly', 'monthly', 'quarterly', 'yearly');

create type public.subscription_category as enum (
  'streaming',
  'music',
  'software',
  'cloud_storage',
  'news',
  'gaming',
  'fitness',
  'utilities',
  'phone_internet',
  'insurance',
  'education',
  'other'
);

create type public.file_side as enum ('front', 'back', 'other');

create type public.reminder_status as enum ('pending', 'sent', 'failed', 'skipped');

-- ---------------------------------------------------------------------------
-- Shared trigger functions
-- ---------------------------------------------------------------------------

-- Keeps updated_at correct no matter which client writes the row.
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

-- Records who created a row. The value comes from the verified JWT, so a
-- client cannot pretend somebody else created it. Server-side jobs (no JWT)
-- keep whatever value they pass.
create function private.set_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

-- Rows never move between households. Without this, a member of two
-- households could "move" a document from one into the other.
create function private.prevent_household_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.household_id is distinct from old.household_id then
    raise exception 'household_id cannot be changed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
