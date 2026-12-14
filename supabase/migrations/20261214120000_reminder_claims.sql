-- =============================================================================
-- 9. Reminder claiming and storage clean-up (used by the daily job)
--
-- "Never send the same reminder twice" works like this:
--   1. CLAIM: insert a 'pending' log row per reminder. The unique indexes on
--      (user, item, due date, offset) make a second claim do nothing, even if
--      two copies of the job run at the same moment.
--   2. SEND the email for the rows this run actually claimed.
--   3. Mark them 'sent' or 'failed'.
-- Failed rows (and rows stuck in 'pending' because a run crashed mid-way)
-- can be claimed again, up to 3 attempts, so a temporary email outage does
-- not lose reminders. Resend also gets an idempotency key per email.
--
-- Both functions are for the server only (service role): normal users
-- cannot call them.
-- =============================================================================

create function public.claim_reminders(p_items jsonb)
returns setof public.reminder_log
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with items as (
    select *
    from jsonb_to_recordset(p_items) as x(
      user_id uuid,
      household_id uuid,
      document_id uuid,
      subscription_id uuid,
      due_date date,
      offset_days smallint,
      subject text
    )
  ),
  retried as (
    update public.reminder_log r
    set status = 'pending', attempts = r.attempts + 1, error = null, subject = i.subject
    from items i
    where r.user_id = i.user_id
      and r.due_date = i.due_date
      and r.offset_days = i.offset_days
      and r.document_id is not distinct from i.document_id
      and r.subscription_id is not distinct from i.subscription_id
      and r.attempts < 3
      and (
        r.status = 'failed'
        or (r.status = 'pending' and r.created_at < now() - interval '1 hour')
      )
    returning r.*
  ),
  inserted as (
    insert into public.reminder_log (
      user_id, household_id, document_id, subscription_id,
      due_date, offset_days, status, attempts, subject
    )
    select
      user_id, household_id, document_id, subscription_id,
      due_date, offset_days, 'pending', 1, subject
    from items
    -- A unique index hit means this reminder is already claimed or sent.
    on conflict do nothing
    returning *
  )
  select * from inserted
  union all
  select * from retried;
end;
$$;

-- Photos uploaded but never confirmed (the browser closed between upload and
-- the server check) leave files with no document_files row. They are private
-- and invisible, but should not pile up in the free storage quota.
create function public.orphaned_photo_paths(p_older_than interval default interval '1 day')
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'document-files'
    and o.created_at < now() - p_older_than
    and not exists (
      select 1 from public.document_files f where f.storage_path = o.name
    )
  limit 500;
$$;

revoke execute on function public.claim_reminders(jsonb) from public, anon, authenticated;
revoke execute on function public.orphaned_photo_paths(interval) from public, anon, authenticated;
grant execute on function public.claim_reminders(jsonb) to service_role;
grant execute on function public.orphaned_photo_paths(interval) to service_role;
