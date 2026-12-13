-- Schema-wide safety checks and the sign up trigger.
begin;
create extension if not exists pgtap with schema extensions;

select plan(12);

-- ---------------------------------------------------------------------------
-- RLS must be on for every table in the public schema. This test fails the
-- moment someone adds a table and forgets to protect it.
-- ---------------------------------------------------------------------------
select is(
  (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity),
  0::bigint,
  'Row Level Security is enabled on every public table'
);

select is(
  (select count(*) from information_schema.role_table_grants
   where table_schema = 'public' and grantee = 'anon'),
  0::bigint,
  'anon has no privileges on any public table'
);

select ok(
  not has_schema_privilege('anon', 'private', 'usage'),
  'anon cannot use the private schema'
);

select ok(
  not has_function_privilege('anon', 'public.accept_invite(text)', 'execute'),
  'anon cannot call accept_invite'
);

select ok(
  has_function_privilege('anon', 'public.get_invite_preview(text)', 'execute'),
  'anon can preview an invite (needed before signing up)'
);

select ok(
  (select not public from storage.buckets where id = 'document-files'),
  'document-files bucket is private'
);

select is(
  (select allowed_mime_types from storage.buckets where id = 'document-files'),
  array['image/webp', 'image/jpeg', 'image/png'],
  'bucket only accepts webp, jpeg and png (never svg or html)'
);

-- ---------------------------------------------------------------------------
-- Sign up trigger: a new auth user gets a complete, consistent setup.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data)
values (
  '11111111-1111-1111-1111-111111111111',
  'alice@example.com',
  '{"full_name": "Alice Example"}'
);

select is(
  (select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Alice Example',
  'profile is created with the full name'
);

select is(
  (select h.name
   from public.profiles p
   join public.households h on h.id = p.active_household_id
   where p.id = '11111111-1111-1111-1111-111111111111'),
  'Alice''s household',
  'a personal household is created and set as active'
);

select is(
  (select role::text from public.household_members
   where user_id = '11111111-1111-1111-1111-111111111111'),
  'owner',
  'the new user owns their household'
);

select is(
  (select count(*) from public.people
   where user_id = '11111111-1111-1111-1111-111111111111' and relationship = 'Me'),
  1::bigint,
  'a person row for the user is created'
);

select is(
  (select document_offsets from public.reminder_settings
   where user_id = '11111111-1111-1111-1111-111111111111'),
  '{90,30,7}'::smallint[],
  'default reminder settings are created (90, 30 and 7 days)'
);

select * from finish();
rollback;
