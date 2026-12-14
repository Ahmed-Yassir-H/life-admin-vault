-- The daily job's "claim before send" step: each reminder is claimed once.
begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com');
insert into public.households (id, name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Test family');
insert into public.household_members (household_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'owner');
insert into public.people (id, household_id, display_name) values
  ('a0000000-0000-0000-0000-0000000000a1', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Alice');
insert into public.documents (id, household_id, person_id, type, title, expiry_date) values
  ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a',
   'a0000000-0000-0000-0000-0000000000a1', 'passport', 'Passport', '2027-01-12');

create temp table claim_input as
select jsonb_build_array(jsonb_build_object(
  'user_id', '11111111-1111-1111-1111-111111111111',
  'household_id', 'aaaaaaaa-0000-0000-0000-00000000000a',
  'document_id', 'd0000000-0000-0000-0000-000000000001',
  'subscription_id', null,
  'due_date', '2027-01-12',
  'offset_days', 30,
  'subject', 'Passport expires in 30 days'
)) as items;

select is(
  (select count(*) from public.claim_reminders((select items from claim_input))),
  1::bigint, 'the first run claims the reminder');

select is(
  (select count(*) from public.claim_reminders((select items from claim_input))),
  0::bigint, 'a second run (or a parallel one) claims nothing: no double send');

update public.reminder_log set status = 'sent', sent_at = now();
select is(
  (select count(*) from public.claim_reminders((select items from claim_input))),
  0::bigint, 'a sent reminder is never claimed again');

-- A failed send can be retried...
update public.reminder_log set status = 'failed', attempts = 1;
select is(
  (select attempts from public.claim_reminders((select items from claim_input))),
  2::smallint, 'a failed reminder is retried and the attempt is counted');

-- ...but not forever.
update public.reminder_log set status = 'failed', attempts = 3;
select is(
  (select count(*) from public.claim_reminders((select items from claim_input))),
  0::bigint, 'after 3 failed attempts the reminder is given up');

-- A run that crashed after claiming leaves 'pending' rows: retried after an hour.
update public.reminder_log set status = 'pending', attempts = 1, created_at = now() - interval '2 hours';
select is(
  (select count(*) from public.claim_reminders((select items from claim_input))),
  1::bigint, 'a reminder stuck in pending from a crashed run is picked up again');

-- Users cannot call it: only the server (service role) can.
select ok(
  not has_function_privilege('authenticated', 'public.claim_reminders(jsonb)', 'execute'),
  'signed-in users cannot claim reminders');
select ok(
  not has_function_privilege('anon', 'public.orphaned_photo_paths(interval)', 'execute'),
  'anonymous visitors cannot list storage paths');

select * from finish();
rollback;
