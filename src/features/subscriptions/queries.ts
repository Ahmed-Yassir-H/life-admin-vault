import "server-only";

import { createClient } from "@/lib/supabase/server";

/**
 * Read queries for subscriptions. RLS already limits rows to the user's
 * households; the household_id filter picks which one to show.
 */
const COLUMNS = `
  id, household_id, person_id, name, amount_minor, currency, billing_cycle,
  next_renewal_date, category, payment_method_label, is_active,
  reminders_enabled, notes,
  person:people (id, display_name, color)
` as const;

export async function listSubscriptions(householdId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select(COLUMNS)
    .eq("household_id", householdId)
    .order("next_renewal_date")
    .order("name");

  if (error) throw new Error("Could not load subscriptions.");
  return data;
}

export type SubscriptionRow = Awaited<
  ReturnType<typeof listSubscriptions>
>[number];

export async function getSubscription(householdId: string, id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select(COLUMNS)
    .eq("household_id", householdId)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error("Could not load this subscription.");
  return data;
}
