-- Row Level Security: who can read and change what.
--
-- Cast (household "Test family", id ...0a):
--   alice   owner      adam    admin
--   bob     member     vera    viewer
--   mallory outsider with her own household (id ...0b)
begin;
create extension if not exists pgtap with schema extensions;

select plan(36);

-- Helper: act as a signed-in user for the following statements.
create schema tests;
grant usage on schema tests to anon, authenticated;
create function tests.login_as(p_user_id uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Fixtures (inserted as the postgres superuser, so RLS does not apply)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}'),
  ('55555555-5555-5555-5555-555555555555', 'adam@example.com', '{"full_name":"Adam"}'),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com', '{"full_name":"Bob"}'),
  ('33333333-3333-3333-3333-333333333333', 'vera@example.com', '{"full_name":"Vera"}'),
  ('44444444-4444-4444-4444-444444444444', 'mallory@example.com', '{"full_name":"Mallory"}');

insert into public.households (id, name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Test family'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Mallory family');

insert into public.household_members (household_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '55555555-5555-5555-5555-555555555555', 'admin'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '22222222-2222-2222-2222-222222222222', 'member'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '33333333-3333-3333-3333-333333333333', 'viewer'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', '44444444-4444-4444-4444-444444444444', 'owner');

insert into public.people (id, household_id, user_id, display_name) values
  ('a0000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'Alice'),
  ('a0000000-0000-0000-0000-0000000000a2', 'aaaaaaaa-0000-0000-0000-00000000000a', null, 'Kid'),
  ('b0000000-0000-0000-0000-0000000000b1', 'bbbbbbbb-0000-0000-0000-00000000000b', '44444444-4444-4444-4444-444444444444', 'Mallory');

insert into public.documents (id, household_id, person_id, type, title, expiry_date) values
  ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a',
   'a0000000-0000-0000-0000-0000000000a1', 'passport', 'Alice passport', '2030-01-01');

insert into public.subscriptions (household_id, name, amount_minor, currency, billing_cycle, next_renewal_date)
values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Netflix', 1099, 'GBP', 'monthly', '2027-01-05');

insert into public.household_invites (household_id, email, role, token_hash) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'friend@example.com', 'member',
   encode(sha256('fixture-token'::bytea), 'hex'));

-- ===========================================================================
-- Outsider (mallory)
-- ===========================================================================
select tests.login_as('44444444-4444-4444-4444-444444444444');

select is(
  (select count(*) from public.households where id = 'aaaaaaaa-0000-0000-0000-00000000000a'),
  0::bigint, 'outsider cannot see another household');

select is(
  (select count(*) from public.documents),
  0::bigint, 'outsider sees no documents from other households');

select is(
  (select count(*) from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  0::bigint, 'outsider cannot read profiles of strangers');

select throws_ok(
  $$ insert into public.documents (household_id, person_id, type, title)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-0000000000a1', 'other', 'Injected') $$,
  '42501', null, 'outsider cannot add a document to another household');

update public.documents set title = 'Hacked' where id = 'd0000000-0000-0000-0000-000000000001';
delete from public.documents where id = 'd0000000-0000-0000-0000-000000000001';

select throws_ok(
  $$ update public.profiles set active_household_id = 'aaaaaaaa-0000-0000-0000-00000000000a'
     where id = '44444444-4444-4444-4444-444444444444' $$,
  '42501', null, 'cannot switch the active household to one you are not in');

reset role;
select is(
  (select title from public.documents where id = 'd0000000-0000-0000-0000-000000000001'),
  'Alice passport', 'outsider update and delete silently affect nothing');

-- ===========================================================================
-- Viewer (vera): read only
-- ===========================================================================
select tests.login_as('33333333-3333-3333-3333-333333333333');

select is((select count(*) from public.documents), 1::bigint, 'viewer can read household documents');
select is((select count(*) from public.subscriptions), 1::bigint, 'viewer can read household subscriptions');
select is((select count(*) from public.household_invites), 0::bigint, 'viewer cannot read invites');

select throws_ok(
  $$ insert into public.documents (household_id, person_id, type, title)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-0000000000a1', 'other', 'Nope') $$,
  '42501', null, 'viewer cannot add documents');

select throws_ok(
  $$ insert into public.subscriptions (household_id, name, amount_minor, currency, billing_cycle, next_renewal_date)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Nope', 100, 'GBP', 'monthly', '2027-01-01') $$,
  '42501', null, 'viewer cannot add subscriptions');

update public.documents set title = 'Edited by viewer' where id = 'd0000000-0000-0000-0000-000000000001';
delete from public.household_members where user_id = '22222222-2222-2222-2222-222222222222';

reset role;
select is(
  (select title from public.documents where id = 'd0000000-0000-0000-0000-000000000001'),
  'Alice passport', 'viewer cannot edit documents');
select is(
  (select count(*) from public.household_members where user_id = '22222222-2222-2222-2222-222222222222'
     and household_id = 'aaaaaaaa-0000-0000-0000-00000000000a'),
  1::bigint, 'viewer cannot remove other members');

-- ===========================================================================
-- Member (bob): edits data, but not people's accounts, roles or settings
-- ===========================================================================
select tests.login_as('22222222-2222-2222-2222-222222222222');

select lives_ok(
  $$ insert into public.documents (household_id, person_id, type, title, number_last4)
     values ('aaaaaaaa-0000-0000-0000-00000000000a',
             'a0000000-0000-0000-0000-0000000000a2', 'passport', 'Kid passport', '4821') $$,
  'member can add a document for a dependent');

select lives_ok(
  $$ update public.documents set title = 'Alice passport (renewed)'
     where id = 'd0000000-0000-0000-0000-000000000001' $$,
  'member can edit documents');

select throws_ok(
  $$ insert into public.documents (id, household_id, person_id, type, title)
     values ('d0000000-0000-0000-0000-000000000009', 'aaaaaaaa-0000-0000-0000-00000000000a',
             'a0000000-0000-0000-0000-0000000000a1', 'other', 'Chosen id') $$,
  '42501', null, 'clients cannot choose row ids or other server-set columns');

select throws_ok(
  $$ insert into public.documents (household_id, person_id, type, title)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-0000000000b1', 'other', 'Wrong person') $$,
  '23503', null, 'a document cannot point at a person from another household');

select throws_ok(
  $$ insert into public.documents (household_id, person_id, type, title, number_last4)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-0000000000a1', 'passport', 'Too much', '123456789') $$,
  '23514', null, 'only the last 4 characters of a document number can be stored');

select throws_ok(
  $$ update public.documents set household_id = 'bbbbbbbb-0000-0000-0000-00000000000b'
     where id = 'd0000000-0000-0000-0000-000000000001' $$,
  '42501', null, 'documents cannot be moved to another household');

select throws_ok(
  $$ update public.household_members set role = 'owner'
     where user_id = '22222222-2222-2222-2222-222222222222' $$,
  '42501', null, 'member cannot change their own role');

select throws_ok(
  $$ insert into public.people (household_id, display_name, user_id)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Fake', '44444444-4444-4444-4444-444444444444') $$,
  '42501', null, 'member cannot link a person to someone else''s account');

select throws_ok(
  $$ insert into public.reminder_log (user_id, household_id, document_id, due_date, offset_days)
     values ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-0000-0000-0000-00000000000a',
             'd0000000-0000-0000-0000-000000000001', '2030-01-01', 7) $$,
  '42501', null, 'users cannot write to the reminder log');

select is((select count(*) from public.household_invites), 0::bigint, 'member cannot read invites');
select is(
  (select count(*) from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  1::bigint, 'members can see co-members'' profiles');

update public.households set name = 'Renamed by member' where id = 'aaaaaaaa-0000-0000-0000-00000000000a';
delete from public.people where id = 'a0000000-0000-0000-0000-0000000000a2';

reset role;
select is(
  (select created_by from public.documents where title = 'Kid passport'),
  '22222222-2222-2222-2222-222222222222'::uuid, 'created_by is taken from the login, not the client');
select is(
  (select name from public.households where id = 'aaaaaaaa-0000-0000-0000-00000000000a'),
  'Test family', 'member cannot rename the household');
select is(
  (select count(*) from public.people where id = 'a0000000-0000-0000-0000-0000000000a2'),
  1::bigint, 'member cannot delete people (admin only)');

-- ===========================================================================
-- Admin (adam): manages people and invites, but not the owner or admins
-- ===========================================================================
select tests.login_as('55555555-5555-5555-5555-555555555555');

select is((select count(*) from public.household_invites), 1::bigint, 'admin can read invites');

select lives_ok(
  $$ insert into public.household_invites (household_id, email, role, token_hash)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'cousin@example.com', 'viewer',
             encode(sha256('admin-token'::bytea), 'hex')) $$,
  'admin can invite a viewer');

select throws_ok(
  $$ insert into public.household_invites (household_id, email, role, token_hash)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'boss@example.com', 'admin',
             encode(sha256('admin-token-2'::bytea), 'hex')) $$,
  '42501', null, 'only the owner can invite another admin');

update public.households set name = 'The Testers' where id = 'aaaaaaaa-0000-0000-0000-00000000000a';
delete from public.household_members where user_id = '33333333-3333-3333-3333-333333333333';
delete from public.household_members where user_id = '11111111-1111-1111-1111-111111111111';
delete from public.households where id = 'aaaaaaaa-0000-0000-0000-00000000000a';

reset role;
select is(
  (select name from public.households where id = 'aaaaaaaa-0000-0000-0000-00000000000a'),
  'The Testers', 'admin can rename the household');
select is(
  (select count(*) from public.household_members where user_id = '33333333-3333-3333-3333-333333333333'
     and household_id = 'aaaaaaaa-0000-0000-0000-00000000000a'),
  0::bigint, 'admin can remove a viewer');
select is(
  (select count(*) from public.household_members where user_id = '11111111-1111-1111-1111-111111111111'
     and household_id = 'aaaaaaaa-0000-0000-0000-00000000000a'),
  1::bigint, 'nobody can remove the owner');

-- ===========================================================================
-- Owner (alice)
-- ===========================================================================
select tests.login_as('11111111-1111-1111-1111-111111111111');

select lives_ok(
  $$ insert into public.household_invites (household_id, email, role, token_hash)
     values ('aaaaaaaa-0000-0000-0000-00000000000a', 'partner@example.com', 'admin',
             encode(sha256('owner-token'::bytea), 'hex')) $$,
  'owner can invite an admin');

delete from public.households where id = 'aaaaaaaa-0000-0000-0000-00000000000a';

reset role;
select is(
  (select count(*) from public.households where id = 'aaaaaaaa-0000-0000-0000-00000000000a'),
  0::bigint, 'owner can delete the household (and with it all its data)');

-- ===========================================================================
-- Anonymous visitors
-- ===========================================================================
set local role anon;
select throws_ok(
  $$ select * from public.documents $$,
  '42501', null, 'anonymous visitors cannot query documents at all');
reset role;

select * from finish();
rollback;
