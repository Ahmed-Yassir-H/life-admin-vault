-- Storage policies for the private document-files bucket.
begin;
create extension if not exists pgtap with schema extensions;

select plan(7);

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

insert into auth.users (id, email) values
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com'),
  ('33333333-3333-3333-3333-333333333333', 'vera@example.com'),
  ('44444444-4444-4444-4444-444444444444', 'mallory@example.com');

insert into public.households (id, name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Test family');
insert into public.household_members (household_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '22222222-2222-2222-2222-222222222222', 'member'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', '33333333-3333-3333-3333-333333333333', 'viewer');
insert into public.people (id, household_id, display_name) values
  ('a0000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Bob');
insert into public.documents (id, household_id, person_id, type, title) values
  ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a',
   'a0000000-0000-0000-0000-0000000000a1', 'passport', 'Bob passport');

-- Member uploads into the right folder.
select tests.login_as('22222222-2222-2222-2222-222222222222');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('document-files',
     'aaaaaaaa-0000-0000-0000-00000000000a/d0000000-0000-0000-0000-000000000001/f0000000-0000-0000-0000-000000000001.webp') $$,
  'a member can upload a photo for a document in their household');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('document-files',
     'aaaaaaaa-0000-0000-0000-00000000000a/d0000000-0000-0000-0000-0000000000ff/f0000000-0000-0000-0000-000000000002.webp') $$,
  '42501', null, 'uploads must belong to a document that exists');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('document-files',
     'aaaaaaaa-0000-0000-0000-00000000000a/d0000000-0000-0000-0000-000000000001/evil.html') $$,
  '42501', null, 'file names outside the expected pattern are rejected');

-- Viewer can see but not upload.
select tests.login_as('33333333-3333-3333-3333-333333333333');
select is(
  (select count(*) from storage.objects where bucket_id = 'document-files'),
  1::bigint, 'a viewer can see household photos');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('document-files',
     'aaaaaaaa-0000-0000-0000-00000000000a/d0000000-0000-0000-0000-000000000001/f0000000-0000-0000-0000-000000000003.webp') $$,
  '42501', null, 'a viewer cannot upload photos');

-- Outsider sees nothing and cannot write into the folder.
select tests.login_as('44444444-4444-4444-4444-444444444444');
select is(
  (select count(*) from storage.objects where bucket_id = 'document-files'),
  0::bigint, 'an outsider cannot see another household''s photos');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('document-files',
     'aaaaaaaa-0000-0000-0000-00000000000a/d0000000-0000-0000-0000-000000000001/f0000000-0000-0000-0000-000000000004.webp') $$,
  '42501', null, 'an outsider cannot upload into another household''s folder');

reset role;
select * from finish();
rollback;
