import "server-only";

import { createClient } from "@/lib/supabase/server";

/**
 * Read queries for documents. They run with the user's session, so RLS
 * already limits results to households the user belongs to; filtering by
 * household_id on top only picks WHICH of those households to show.
 */

const LIST_COLUMNS = `
  id, type, title, number_last4, issuing_country, issue_date, expiry_date,
  reminders_enabled,
  person:people (id, display_name, color)
` as const;

export async function listDocuments(householdId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select(LIST_COLUMNS)
    .eq("household_id", householdId)
    .order("expiry_date", { ascending: true, nullsFirst: false })
    .order("title");

  if (error) throw new Error("Could not load documents.");
  return data;
}

export type DocumentListItem = Awaited<
  ReturnType<typeof listDocuments>
>[number];

export async function getDocument(householdId: string, id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select(
      `
      id, household_id, person_id, type, title, number_last4, issuing_country,
      issue_date, expiry_date, notes, reminders_enabled, created_at, updated_at,
      person:people (id, display_name, color, relationship)
    `,
    )
    .eq("household_id", householdId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error("Could not load this document.");
  return data;
}

export type DocumentDetail = NonNullable<
  Awaited<ReturnType<typeof getDocument>>
>;

export async function listPeople(householdId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("people")
    .select("id, display_name, relationship, color, user_id")
    .eq("household_id", householdId)
    .order("created_at");

  if (error) throw new Error("Could not load household members.");
  return data;
}

export type PersonOption = Awaited<ReturnType<typeof listPeople>>[number];
