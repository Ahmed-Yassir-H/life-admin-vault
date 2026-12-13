-- =============================================================================
-- 6. Set up every new account automatically
--
-- When someone signs up, one transaction creates:
--   profile -> personal household -> owner membership -> "you" person row
--   -> default reminder settings
-- so the app never sees a half-created account.
-- =============================================================================

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- user_metadata is typed by the user at sign up: treat it as untrusted.
  v_full_name text := nullif(left(btrim(new.raw_user_meta_data ->> 'full_name'), 80), '');
  v_first_name text := left(split_part(coalesce(v_full_name, ''), ' ', 1), 40);
  v_household_id uuid;
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, v_full_name);

  insert into public.households (name, created_by)
  values (
    case when v_first_name <> '' then v_first_name || '''s household' else 'My household' end,
    new.id
  )
  returning id into v_household_id;

  insert into public.household_members (household_id, user_id, role)
  values (v_household_id, new.id, 'owner');

  insert into public.people (household_id, user_id, display_name, relationship, created_by)
  values (
    v_household_id,
    new.id,
    coalesce(v_full_name, split_part(new.email, '@', 1)),
    'Me',
    new.id
  );

  insert into public.reminder_settings (user_id) values (new.id);

  update public.profiles set active_household_id = v_household_id where id = new.id;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Keep profiles.email in step when a user changes their email address.
create function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.handle_user_email_change();
