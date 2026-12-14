import "server-only";

import { cache } from "react";

import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** Every household the user belongs to, for the switcher. */
export const listMyHouseholds = cache(async () => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("household_members")
    .select("role, household:households (id, name)")
    .eq("user_id", user.id)
    .order("created_at");

  if (error) throw new Error("Could not load your households.");
  return data.flatMap((m) =>
    m.household
      ? [{ id: m.household.id, name: m.household.name, role: m.role }]
      : [],
  );
});

/**
 * Everything the Household page shows. RLS decides what comes back: for
 * example, invites are only returned to admins and the owner.
 */
export async function getHouseholdOverview(householdId: string) {
  const supabase = await createClient();

  const [members, people, invites, documents] = await Promise.all([
    supabase
      .from("household_members")
      .select("user_id, role, created_at, profile:profiles (full_name, email)")
      .eq("household_id", householdId)
      .order("created_at"),
    supabase
      .from("people")
      .select("id, user_id, display_name, relationship, color")
      .eq("household_id", householdId)
      .order("created_at"),
    supabase
      .from("household_invites")
      .select("id, email, role, expires_at, created_at")
      .eq("household_id", householdId)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("documents")
      .select("person_id")
      .eq("household_id", householdId),
  ]);

  if (members.error || people.error || invites.error || documents.error) {
    throw new Error("Could not load the household.");
  }

  const documentCount = new Map<string, number>();
  for (const { person_id } of documents.data) {
    documentCount.set(person_id, (documentCount.get(person_id) ?? 0) + 1);
  }

  return {
    members: members.data,
    dependents: people.data
      .filter((p) => p.user_id === null)
      .map((p) => ({ ...p, documentCount: documentCount.get(p.id) ?? 0 })),
    invites: invites.data,
  };
}

export type HouseholdOverview = Awaited<
  ReturnType<typeof getHouseholdOverview>
>;
