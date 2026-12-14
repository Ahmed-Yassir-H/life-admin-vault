import "server-only";

import { randomBytes, randomUUID } from "node:crypto";

import { DOCUMENT_FILES_BUCKET } from "@/features/documents/photos/constants";
import { photoPath } from "@/features/documents/photos/schema";
import { todayInTimeZone } from "@/lib/domain/dates";
import { serverEnv } from "@/lib/env/server";
import { createAdminClient } from "@/lib/supabase/admin";

import {
  buildDemoData,
  DEMO_HOUSEHOLD_NAME,
  DEMO_MEMBER_EMAIL,
  DEMO_PEOPLE,
  DEMO_TIME_ZONE,
  type DemoPersonKey,
} from "./demo-data";
import * as images from "./images";

type Admin = ReturnType<typeof createAdminClient>;

/**
 * Rebuilds the shared demo account from scratch. Run nightly by
 * /api/cron/demo-reset and on the first "Try the demo" click.
 *
 * Steps: delete the demo users (and the households they own, with their
 * photos), create them again, then fill "The Taylors" with sample data.
 * Recreating the users also undoes anything a visitor did to the account
 * itself, such as changing its password.
 *
 * Safety (Dev Pattern "Destructive script guard"): accounts are only ever
 * deleted when the auth server says they were CREATED as demo accounts
 * (app_metadata.demo = true, which users cannot edit). If DEMO_EMAIL were
 * ever set to a real person's address by mistake, the reset refuses.
 */
export async function resetDemo(): Promise<{
  email: string;
  documents: number;
}> {
  const demoEmail = serverEnv.DEMO_EMAIL;
  if (!demoEmail) throw new Error("DEMO_EMAIL is not set");

  const admin = createAdminClient();
  const emails = [demoEmail, DEMO_MEMBER_EMAIL].map((e) => e.toLowerCase());

  // 1. Find the existing demo users and check they really are demo users.
  const { data: profiles, error: profileError } = await admin
    .from("profiles")
    .select("id, email")
    .in("email", emails);
  if (profileError) throw new Error("Could not look up demo users");

  for (const profile of profiles) {
    const { data, error } = await admin.auth.admin.getUserById(profile.id);
    if (error) throw new Error("Could not load a demo user");
    if (data.user.app_metadata?.demo !== true) {
      throw new Error(
        `Refusing to reset: ${profile.email} exists but is not a demo account`,
      );
    }
  }

  // 2. Delete what they own: households (cascades to every row in them),
  //    the photos in storage, then the users themselves.
  const ids = profiles.map((p) => p.id);
  if (ids.length > 0) {
    const { data: owned } = await admin
      .from("household_members")
      .select("household_id")
      .in("user_id", ids)
      .eq("role", "owner");
    const householdIds = (owned ?? []).map((m) => m.household_id);

    for (const householdId of householdIds) {
      await removeHouseholdFiles(admin, householdId);
    }
    if (householdIds.length > 0) {
      const { error } = await admin
        .from("households")
        .delete()
        .in("id", householdIds);
      if (error) throw new Error("Could not delete demo households");
    }
    for (const id of ids) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw new Error("Could not delete a demo user");
    }
  }

  // 3. Create the two users. The signup trigger gives each a profile, a
  //    personal household, a "Me" person row and reminder settings.
  const alexId = await createDemoUser(admin, demoEmail, DEMO_PEOPLE.alex.name);
  const samId = await createDemoUser(
    admin,
    DEMO_MEMBER_EMAIL,
    DEMO_PEOPLE.sam.name,
  );

  // 4. Turn Alex's personal household into "The Taylors"...
  const { data: alexMembership, error: membershipError } = await admin
    .from("household_members")
    .select("household_id")
    .eq("user_id", alexId)
    .single();
  if (membershipError) throw new Error("Demo household was not created");
  const householdId = alexMembership.household_id;

  await must(
    admin
      .from("households")
      .update({ name: DEMO_HOUSEHOLD_NAME, base_currency: "GBP" })
      .eq("id", householdId),
  );
  await must(
    admin
      .from("profiles")
      .update({ timezone: DEMO_TIME_ZONE })
      .in("id", [alexId, samId]),
  );

  // ...and move Sam into it as an admin (Sam's own household is removed).
  const { data: samOwn } = await admin
    .from("household_members")
    .select("household_id")
    .eq("user_id", samId)
    .single();
  if (samOwn) {
    await must(admin.from("households").delete().eq("id", samOwn.household_id));
  }
  await must(
    admin
      .from("household_members")
      .insert({ household_id: householdId, user_id: samId, role: "admin" }),
  );
  await must(
    admin
      .from("profiles")
      .update({ active_household_id: householdId })
      .eq("id", samId),
  );
  // Sam never gets email: the address is fake and nobody reads it.
  await must(
    admin
      .from("reminder_settings")
      .update({ email_enabled: false })
      .eq("user_id", samId),
  );

  // 5. People: Alex's row exists already; add Sam and the two children.
  const personIds = {} as Record<DemoPersonKey, string>;
  const { data: alexPerson } = await admin
    .from("people")
    .select("id")
    .eq("household_id", householdId)
    .eq("user_id", alexId)
    .single();
  if (!alexPerson) throw new Error("Demo person row was not created");
  personIds.alex = alexPerson.id;
  await must(
    admin
      .from("people")
      .update({ display_name: DEMO_PEOPLE.alex.name, color: "indigo" })
      .eq("id", alexPerson.id),
  );

  for (const key of ["sam", "mia", "leo"] as const) {
    const person = DEMO_PEOPLE[key];
    const { data, error } = await admin
      .from("people")
      .insert({
        household_id: householdId,
        user_id: key === "sam" ? samId : null,
        display_name: person.name,
        relationship: person.relationship,
        color: person.color,
        created_by: alexId,
      })
      .select("id")
      .single();
    if (error) throw new Error("Could not add demo people");
    personIds[key] = data.id;
  }

  // 6. Documents, their sample photos, and subscriptions.
  const today = todayInTimeZone(DEMO_TIME_ZONE);
  const demo = buildDemoData(today);
  const documentIds = new Map<string, string>();

  for (const doc of demo.documents) {
    const { data, error } = await admin
      .from("documents")
      .insert({
        household_id: householdId,
        person_id: personIds[doc.person],
        type: doc.type,
        title: doc.title,
        number_last4: doc.number_last4,
        issuing_country: doc.issuing_country,
        issue_date: doc.issue_date,
        expiry_date: doc.expiry_date,
        notes: doc.notes,
        created_by: alexId,
      })
      .select("id")
      .single();
    if (error) throw new Error(`Could not add demo document ${doc.key}`);
    documentIds.set(doc.key, data.id);

    if (doc.photo) {
      const bytes = Buffer.from(images[doc.photo], "base64");
      const path = photoPath(householdId, data.id, randomUUID(), "webp");
      const { error: uploadError } = await admin.storage
        .from(DOCUMENT_FILES_BUCKET)
        .upload(path, bytes, { contentType: "image/webp" });
      if (uploadError) throw new Error("Could not upload a demo photo");
      await must(
        admin.from("document_files").insert({
          document_id: data.id,
          household_id: householdId,
          storage_path: path,
          side: "front",
          mime_type: "image/webp",
          size_bytes: bytes.length,
          uploaded_by: alexId,
        }),
      );
    }
  }

  await must(
    admin.from("subscriptions").insert(
      demo.subscriptions.map((s) => ({
        household_id: householdId,
        person_id: s.person ? personIds[s.person] : null,
        name: s.name,
        amount_minor: s.amount_minor,
        currency: s.currency,
        billing_cycle: s.billing_cycle,
        next_renewal_date: s.next_renewal_date,
        category: s.category,
        payment_method_label: s.payment_method_label,
        is_active: s.is_active,
        created_by: alexId,
      })),
    ),
  );

  // 7. A little reminder history for the Settings outbox.
  const titles = new Map(demo.documents.map((d) => [d.key, d]));
  await must(
    admin.from("reminder_log").insert(
      demo.reminderHistory.map((entry) => {
        const doc = titles.get(entry.document)!;
        const owner = DEMO_PEOPLE[doc.person].name.split(" ")[0];
        const sentAt = new Date(Date.now() - entry.sentDaysAgo * 86_400_000);
        return {
          user_id: alexId,
          household_id: householdId,
          document_id: documentIds.get(entry.document)!,
          due_date: entry.dueDate,
          offset_days: entry.offset,
          status: "skipped" as const,
          attempts: 1,
          subject: `${owner}'s ${doc.title.toLowerCase()} expires in ${entry.offset} days`,
          error: "Demo account: emails are never sent",
          created_at: sentAt.toISOString(),
        };
      }),
    ),
  );

  return { email: demoEmail, documents: demo.documents.length };
}

async function createDemoUser(admin: Admin, email: string, fullName: string) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    // Nobody knows this password: the demo signs in with a one-time link
    // made on the server, so there is no shared password to leak or change.
    password: randomBytes(32).toString("base64url"),
    user_metadata: { full_name: fullName },
    app_metadata: { demo: true },
  });
  if (error || !data.user) throw new Error("Could not create a demo user");
  return data.user.id;
}

/** Storage has no "delete folder": list each document folder, then remove. */
async function removeHouseholdFiles(admin: Admin, householdId: string) {
  const bucket = admin.storage.from(DOCUMENT_FILES_BUCKET);
  const { data: folders } = await bucket.list(householdId, { limit: 1000 });
  for (const folder of folders ?? []) {
    const prefix = `${householdId}/${folder.name}`;
    const { data: files } = await bucket.list(prefix, { limit: 100 });
    const paths = (files ?? []).map((f) => `${prefix}/${f.name}`);
    if (paths.length > 0) await bucket.remove(paths);
  }
}

async function must(query: PromiseLike<{ error: unknown }>) {
  const { error } = await query;
  if (error) {
    console.error("[demo] reset step failed", error);
    throw new Error("Demo reset failed");
  }
}
