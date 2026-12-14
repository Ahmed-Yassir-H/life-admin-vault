import "server-only";

import { listDocuments } from "@/features/documents/queries";
import { listSubscriptions } from "@/features/subscriptions/queries";
import type { ActiveHousehold } from "@/lib/household";
import { createClient } from "@/lib/supabase/server";

/** Everything the dashboard needs, loaded in parallel. */
export async function getDashboardData(household: ActiveHousehold) {
  const supabase = await createClient();

  const [documents, subscriptions, people, members, photos, settings] =
    await Promise.all([
      listDocuments(household.id),
      listSubscriptions(household.id),
      supabase
        .from("people")
        .select("id", { count: "exact", head: true })
        .eq("household_id", household.id)
        .is("user_id", null),
      supabase
        .from("household_members")
        .select("user_id", { count: "exact", head: true })
        .eq("household_id", household.id),
      supabase
        .from("document_files")
        .select("id", { count: "exact", head: true })
        .eq("household_id", household.id),
      supabase
        .from("reminder_settings")
        .select("email_enabled")
        .eq("user_id", household.userId)
        .maybeSingle(),
    ]);

  return {
    documents,
    subscriptions,
    dependentCount: people.count ?? 0,
    memberCount: members.count ?? 0,
    photoCount: photos.count ?? 0,
    remindersOn: settings.data?.email_enabled ?? false,
  };
}
