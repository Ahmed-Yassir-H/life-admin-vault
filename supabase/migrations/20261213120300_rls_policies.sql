-- =============================================================================
-- 4. Row Level Security policies
--
-- Permission matrix (minimum role per action):
--
--   table               select   insert   update   delete
--   households          viewer   (rpc)    admin    owner
--   household_members   viewer   (rpc)    (rpc)    see policy
--   people              viewer   member   member   admin
--   documents           viewer   member   member   member
--   document_files      viewer   member   -        member
--   subscriptions       viewer   member   member   member
--   household_invites   admin    admin    admin    admin
--   profiles            self + people you share a household with (read)
--   reminder_settings   self only
--   reminder_log        self only (read)
--
-- Every policy is "to authenticated": anonymous visitors get nothing.
-- UPDATE policies repeat the rule in WITH CHECK so a row cannot be edited
-- into a state the user would not be allowed to create.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "Read own profile and household co-members"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select private.co_member_ids()));

create policy "Update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and (
      active_household_id is null
      or active_household_id in (select private.my_households())
    )
  );

-- ---------------------------------------------------------------------------
-- households
-- ---------------------------------------------------------------------------
create policy "Members read their households"
  on public.households for select to authenticated
  using (id in (select private.my_households()));

create policy "Admins update household settings"
  on public.households for update to authenticated
  using (id in (select private.my_households('admin')))
  with check (id in (select private.my_households('admin')));

create policy "Owners delete households"
  on public.households for delete to authenticated
  using (id in (select private.my_households('owner')));

-- ---------------------------------------------------------------------------
-- household_members
-- ---------------------------------------------------------------------------
create policy "Members see who else is in their households"
  on public.household_members for select to authenticated
  using (household_id in (select private.my_households()));

-- Removing someone:
--   * anyone (except the owner) may leave a household,
--   * admins may remove members and viewers,
--   * the owner may remove anyone except themselves.
create policy "Leave or remove members"
  on public.household_members for delete to authenticated
  using (
    role <> 'owner'
    and (
      user_id = (select auth.uid())
      or (role in ('member', 'viewer') and household_id in (select private.my_households('admin')))
      or household_id in (select private.my_households('owner'))
    )
  );

-- ---------------------------------------------------------------------------
-- people (account holders and dependents)
-- ---------------------------------------------------------------------------
create policy "Members read people"
  on public.people for select to authenticated
  using (household_id in (select private.my_households()));

create policy "Members add dependents"
  on public.people for insert to authenticated
  with check (household_id in (select private.my_households('member')));

create policy "Members edit people"
  on public.people for update to authenticated
  using (household_id in (select private.my_households('member')))
  with check (household_id in (select private.my_households('member')));

-- Only dependents can be deleted here. People linked to an account leave
-- by removing their membership instead.
create policy "Admins delete dependents"
  on public.people for delete to authenticated
  using (user_id is null and household_id in (select private.my_households('admin')));

-- ---------------------------------------------------------------------------
-- documents
-- ---------------------------------------------------------------------------
create policy "Members read documents"
  on public.documents for select to authenticated
  using (household_id in (select private.my_households()));

create policy "Members add documents"
  on public.documents for insert to authenticated
  with check (household_id in (select private.my_households('member')));

create policy "Members edit documents"
  on public.documents for update to authenticated
  using (household_id in (select private.my_households('member')))
  with check (household_id in (select private.my_households('member')));

create policy "Members delete documents"
  on public.documents for delete to authenticated
  using (household_id in (select private.my_households('member')));

-- ---------------------------------------------------------------------------
-- document_files
-- ---------------------------------------------------------------------------
create policy "Members read document files"
  on public.document_files for select to authenticated
  using (household_id in (select private.my_households()));

create policy "Members add document files"
  on public.document_files for insert to authenticated
  with check (household_id in (select private.my_households('member')));

create policy "Members delete document files"
  on public.document_files for delete to authenticated
  using (household_id in (select private.my_households('member')));

-- ---------------------------------------------------------------------------
-- subscriptions
-- ---------------------------------------------------------------------------
create policy "Members read subscriptions"
  on public.subscriptions for select to authenticated
  using (household_id in (select private.my_households()));

create policy "Members add subscriptions"
  on public.subscriptions for insert to authenticated
  with check (household_id in (select private.my_households('member')));

create policy "Members edit subscriptions"
  on public.subscriptions for update to authenticated
  using (household_id in (select private.my_households('member')))
  with check (household_id in (select private.my_households('member')));

create policy "Members delete subscriptions"
  on public.subscriptions for delete to authenticated
  using (household_id in (select private.my_households('member')));

-- ---------------------------------------------------------------------------
-- reminder_settings (personal)
-- ---------------------------------------------------------------------------
create policy "Read own reminder settings"
  on public.reminder_settings for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Create own reminder settings"
  on public.reminder_settings for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Update own reminder settings"
  on public.reminder_settings for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- reminder_log (personal, read only; the cron job writes with the service role)
-- ---------------------------------------------------------------------------
create policy "Read own reminder log"
  on public.reminder_log for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- household_invites (admins and owners)
-- ---------------------------------------------------------------------------
create policy "Admins read invites"
  on public.household_invites for select to authenticated
  using (household_id in (select private.my_households('admin')));

-- Admins may invite members and viewers; only the owner may invite admins.
create policy "Admins create invites"
  on public.household_invites for insert to authenticated
  with check (
    household_id in (select private.my_households('admin'))
    and (role <> 'admin' or household_id in (select private.my_households('owner')))
  );

create policy "Admins revoke invites"
  on public.household_invites for update to authenticated
  using (household_id in (select private.my_households('admin')))
  with check (household_id in (select private.my_households('admin')));

create policy "Admins delete invites"
  on public.household_invites for delete to authenticated
  using (household_id in (select private.my_households('admin')));
