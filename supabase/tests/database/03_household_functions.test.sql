-- Household functions: create, invite preview/accept, roles, ownership.
begin;
create extension if not exists pgtap with schema extensions;

select plan(21);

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

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com', '{"full_name":"Alice"}'),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com', '{"full_name":"Bob"}'),
  ('44444444-4444-4444-4444-444444444444', 'mallory@example.com', '{"full_name":"Mallory"}');

insert into public.households (id, name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Test family');
insert into public.household_members (household_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'owner');

-- The app sends the raw token; only its SHA-256 hash is stored.
insert into public.household_invites (household_id, email, role, token_hash, expires_at) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'BOB@example.com', 'member',
   encode(sha256('valid-token-0123456789-abcdefghijklmnop'::bytea), 'hex'), now() + interval '7 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'late@example.com', 'viewer',
   encode(sha256('expired-token-0123456789-abcdefghijklm'::bytea), 'hex'), now() - interval '1 day'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'samtaylor@example.com', 'member',
   encode(sha256('typo-token-0123456789-abcdefghijklmnopqr'::bytea), 'hex'), now() + interval '7 days');

-- ---------------------------------------------------------------------------
-- create_household
-- ---------------------------------------------------------------------------
select tests.login_as('22222222-2222-2222-2222-222222222222');

select isnt(
  public.create_household('Bob side project', 'EUR'),
  null, 'create_household returns the new household id');

select is(
  (select count(*) from public.households where name = 'Bob side project'),
  1::bigint, 'the creator can immediately see the new household');

select throws_ok(
  $$ select public.create_household('   ') $$,
  '22023', 'invalid_name', 'a blank household name is rejected');

-- ---------------------------------------------------------------------------
-- Invites
-- ---------------------------------------------------------------------------
select is(
  (select status from public.get_invite_preview('valid-token-0123456789-abcdefghijklmnop')),
  'valid', 'invite preview works with the secret token');

select is(
  (select email_hint from public.get_invite_preview('valid-token-0123456789-abcdefghijklmnop')),
  'B•••@example.com', 'invite preview hides most of a short email address');

select is(
  (select count(*) from public.get_invite_preview('wrong-token-0123456789-abcdefghijklmnop')),
  0::bigint, 'a wrong token reveals nothing');

select is(
  (select email_hint from public.get_invite_preview('typo-token-0123456789-abcdefghijklmnopqr')),
  'sa••••••r@example.com',
  'longer emails show first 2 and last letter, so a typo (samtaylor vs samtaylor2) is visible');

-- Who is looking at the link? The page uses this to explain instead of failing.
reset role;
-- A real signed-out request carries no user id in its token.
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  (select is_for_me from public.get_invite_preview('valid-token-0123456789-abcdefghijklmnop')),
  null::boolean, 'signed-out visitors get no answer about whose invite it is');

select tests.login_as('44444444-4444-4444-4444-444444444444');
select is(
  (select is_for_me from public.get_invite_preview('valid-token-0123456789-abcdefghijklmnop')),
  false, 'the preview tells another account the invite is not for them');

select tests.login_as('22222222-2222-2222-2222-222222222222');
select is(
  (select is_for_me from public.get_invite_preview('valid-token-0123456789-abcdefghijklmnop')),
  true, 'the preview recognises the invited account (case-insensitive)');

select tests.login_as('11111111-1111-1111-1111-111111111111');
insert into public.household_invites (household_id, email, role, token_hash)
values ('aaaaaaaa-0000-0000-0000-00000000000a', 'someone@example.com', 'viewer',
        encode(sha256('alice-own-token-0123456789-abcdefghijk'::bytea), 'hex'));
select is(
  (select is_inviter from public.get_invite_preview('alice-own-token-0123456789-abcdefghijk')),
  true, 'the preview recognises the person who created the invite');

-- Mallory got hold of Bob's link: it must not work for her.
select tests.login_as('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$ select public.accept_invite('valid-token-0123456789-abcdefghijklmnop') $$,
  'P0001', 'invite_email_mismatch', 'an invite only works for the invited email');

select throws_ok(
  $$ select public.accept_invite('expired-token-0123456789-abcdefghijklm') $$,
  'P0001', 'invite_expired', 'expired invites are rejected');

-- Bob accepts (email matches even though the case differs).
select tests.login_as('22222222-2222-2222-2222-222222222222');
select is(
  public.accept_invite('valid-token-0123456789-abcdefghijklmnop'),
  'aaaaaaaa-0000-0000-0000-00000000000a'::uuid, 'the invited user can accept');

select throws_ok(
  $$ select public.accept_invite('valid-token-0123456789-abcdefghijklmnop') $$,
  'P0001', 'invite_invalid', 'an invite can only be used once');

reset role;
select is(
  (select role::text from public.household_members
   where household_id = 'aaaaaaaa-0000-0000-0000-00000000000a'
     and user_id = '22222222-2222-2222-2222-222222222222'),
  'member', 'accepting adds the user with the invited role');

select is(
  (select count(*) from public.people
   where household_id = 'aaaaaaaa-0000-0000-0000-00000000000a'
     and user_id = '22222222-2222-2222-2222-222222222222'),
  1::bigint, 'accepting adds a person row for the new member');

-- ---------------------------------------------------------------------------
-- Roles and ownership
-- ---------------------------------------------------------------------------
select tests.login_as('22222222-2222-2222-2222-222222222222');
select throws_ok(
  $$ select public.change_member_role('aaaaaaaa-0000-0000-0000-00000000000a',
       '22222222-2222-2222-2222-222222222222', 'admin') $$,
  '42501', 'forbidden', 'a member cannot promote themselves');

select tests.login_as('11111111-1111-1111-1111-111111111111');
select lives_ok(
  $$ select public.change_member_role('aaaaaaaa-0000-0000-0000-00000000000a',
       '22222222-2222-2222-2222-222222222222', 'admin') $$,
  'the owner can promote a member to admin');

select lives_ok(
  $$ select public.transfer_ownership('aaaaaaaa-0000-0000-0000-00000000000a',
       '22222222-2222-2222-2222-222222222222') $$,
  'the owner can transfer ownership');

reset role;
select results_eq(
  $$ select user_id::text, role::text from public.household_members
     where household_id = 'aaaaaaaa-0000-0000-0000-00000000000a' order by user_id $$,
  $$ values ('11111111-1111-1111-1111-111111111111', 'admin'),
            ('22222222-2222-2222-2222-222222222222', 'owner') $$,
  'after the transfer the old owner is an admin and there is still exactly one owner');

select * from finish();
rollback;
