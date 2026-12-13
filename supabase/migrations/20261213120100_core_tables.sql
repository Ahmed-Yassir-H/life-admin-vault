-- =============================================================================
-- 2. Core tables, constraints and indexes
--
-- Every table that holds household data carries a household_id. RLS policies
-- (next migrations) use it to decide who may read or write each row.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- profiles: one row per account, created by a trigger on sign up
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email extensions.citext not null,
  full_name text check (char_length(full_name) between 1 and 80),
  -- IANA name such as "Europe/London". Used to work out "today" for reminders.
  timezone text not null default 'Europe/London'
    check (timezone ~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+){0,2}$'),
  active_household_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile for each auth user. Email is synced from auth.users.';

-- ---------------------------------------------------------------------------
-- households: a family or a single person; everything else belongs to one
-- ---------------------------------------------------------------------------
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  base_currency char(3) not null default 'GBP' check (base_currency ~ '^[A-Z]{3}$'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_active_household_fk
  foreign key (active_household_id) references public.households (id) on delete set null;

-- ---------------------------------------------------------------------------
-- household_members: who belongs to which household, and with what role
-- ---------------------------------------------------------------------------
create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.household_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

-- Exactly one owner per household, enforced by the database itself.
create unique index household_members_one_owner
  on public.household_members (household_id)
  where role = 'owner';

-- "Which households am I in?" is asked by every RLS check.
create index household_members_user_idx on public.household_members (user_id, household_id, role);

-- ---------------------------------------------------------------------------
-- people: account holders AND dependents without an account (children)
-- ---------------------------------------------------------------------------
create table public.people (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  -- NULL means a dependent (no login). Set means this person is a member.
  user_id uuid references public.profiles (id) on delete set null,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  relationship text check (char_length(relationship) <= 40),
  color text not null default 'indigo'
    check (color in ('indigo', 'emerald', 'amber', 'rose', 'sky', 'violet', 'orange', 'teal')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- An account appears at most once per household. (NULLs never clash,
  -- so a household can have many dependents.)
  unique (household_id, user_id),
  -- Target for composite foreign keys below.
  unique (id, household_id)
);

create index people_household_idx on public.people (household_id);

-- ---------------------------------------------------------------------------
-- documents: passports, licences, policies, warranties ...
-- ---------------------------------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  person_id uuid not null,
  type public.document_type not null,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  -- Privacy: only the last 4 characters of a document number are ever stored.
  number_last4 text check (number_last4 ~ '^[A-Z0-9]{1,4}$'),
  issuing_country char(2) check (issuing_country ~ '^[A-Z]{2}$'),
  issue_date date,
  expiry_date date,
  notes text check (char_length(notes) <= 2000),
  reminders_enabled boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The person must belong to the SAME household as the document.
  -- (Default NO ACTION: deleting a person who still has documents fails,
  -- but deleting the whole household cascades cleanly.)
  foreign key (person_id, household_id) references public.people (id, household_id),
  check (expiry_date is null or issue_date is null or expiry_date >= issue_date),
  unique (id, household_id)
);

-- Dashboard and reminder queries: "what expires soon in this household?"
create index documents_household_expiry_idx on public.documents (household_id, expiry_date);
create index documents_person_idx on public.documents (person_id);
create index documents_household_type_idx on public.documents (household_id, type);

-- ---------------------------------------------------------------------------
-- document_files: photos of a document, stored in a private bucket
-- ---------------------------------------------------------------------------
create table public.document_files (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  household_id uuid not null,
  storage_path text not null unique,
  side public.file_side not null default 'front',
  mime_type text not null check (mime_type in ('image/webp', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (document_id, household_id)
    references public.documents (id, household_id) on delete cascade,
  -- The storage path must live inside this household's and document's folder.
  check (storage_path like household_id::text || '/' || document_id::text || '/%')
);

create index document_files_document_idx on public.document_files (document_id);

-- ---------------------------------------------------------------------------
-- subscriptions: recurring payments
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  person_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  -- Money is stored in minor units (pence, cents) as an integer.
  -- Floats cannot represent 0.1 exactly and would drift when summed.
  amount_minor integer not null check (amount_minor between 0 and 100000000),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  billing_cycle public.billing_cycle not null,
  next_renewal_date date not null,
  category public.subscription_category not null default 'other',
  -- A label only, such as "Visa ending 1234". Never a full card number.
  payment_method_label text check (char_length(payment_method_label) <= 40),
  is_active boolean not null default true,
  reminders_enabled boolean not null default true,
  notes text check (char_length(notes) <= 1000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Optional "who is this for". Removing the person keeps the subscription.
  foreign key (person_id, household_id)
    references public.people (id, household_id) on delete set null (person_id)
);

create index subscriptions_household_renewal_idx
  on public.subscriptions (household_id, next_renewal_date);

-- ---------------------------------------------------------------------------
-- reminder_settings: when each user wants to be emailed
-- ---------------------------------------------------------------------------
create table public.reminder_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email_enabled boolean not null default true,
  document_offsets smallint[] not null default '{90,30,7}',
  subscription_offsets smallint[] not null default '{3}',
  updated_at timestamptz not null default now(),
  check (
    cardinality(document_offsets) between 1 and 6
    and array_position(document_offsets, null) is null
    and 0 <= all (document_offsets) and 365 >= all (document_offsets)
  ),
  check (
    cardinality(subscription_offsets) between 1 and 6
    and array_position(subscription_offsets, null) is null
    and 0 <= all (subscription_offsets) and 365 >= all (subscription_offsets)
  )
);

-- ---------------------------------------------------------------------------
-- reminder_log: every reminder we tried to send (never send one twice)
-- ---------------------------------------------------------------------------
create table public.reminder_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  document_id uuid references public.documents (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete cascade,
  -- The expiry/renewal date this reminder was about. If the date changes
  -- (passport renewed), a fresh set of reminders becomes possible.
  due_date date not null,
  offset_days smallint not null check (offset_days between 0 and 365),
  status public.reminder_status not null default 'pending',
  attempts smallint not null default 0,
  provider_message_id text,
  error text check (char_length(error) <= 500),
  -- Copy of what was sent, for the in-app email outbox.
  subject text check (char_length(subject) <= 200),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  check (num_nonnulls(document_id, subscription_id) = 1)
);

-- The idempotency keys: one reminder per user, item, due date and offset.
create unique index reminder_log_document_once
  on public.reminder_log (user_id, document_id, due_date, offset_days)
  where document_id is not null;

create unique index reminder_log_subscription_once
  on public.reminder_log (user_id, subscription_id, due_date, offset_days)
  where subscription_id is not null;

create index reminder_log_user_recent_idx on public.reminder_log (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- household_invites: pending invitations by email
-- ---------------------------------------------------------------------------
create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  email extensions.citext not null
    check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- Ownership is transferred, never granted by invite.
  role public.household_role not null default 'member' check (role <> 'owner'),
  -- SHA-256 of the secret token in the invite link. The token itself is
  -- never stored, so a database leak cannot be used to join households.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- Only one open invite per email per household.
create unique index household_invites_one_open
  on public.household_invites (household_id, email)
  where accepted_at is null and revoked_at is null;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create trigger set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.households
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.people
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.documents
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.subscriptions
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.reminder_settings
  for each row execute function private.set_updated_at();

create trigger set_created_by before insert on public.households
  for each row execute function private.set_created_by();
create trigger set_created_by before insert on public.people
  for each row execute function private.set_created_by();
create trigger set_created_by before insert on public.documents
  for each row execute function private.set_created_by();
create trigger set_created_by before insert on public.subscriptions
  for each row execute function private.set_created_by();

create trigger prevent_household_change before update on public.people
  for each row execute function private.prevent_household_change();
create trigger prevent_household_change before update on public.documents
  for each row execute function private.prevent_household_change();
create trigger prevent_household_change before update on public.subscriptions
  for each row execute function private.prevent_household_change();
create trigger prevent_household_change before update on public.household_invites
  for each row execute function private.prevent_household_change();

-- document_files: uploaded_by always comes from the JWT.
create function private.set_uploaded_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.uploaded_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger set_uploaded_by before insert on public.document_files
  for each row execute function private.set_uploaded_by();

-- household_invites: invited_by always comes from the JWT.
create function private.set_invited_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.invited_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger set_invited_by before insert on public.household_invites
  for each row execute function private.set_invited_by();
