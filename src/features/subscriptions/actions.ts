"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  type ActionResult,
  failure,
  validationFailed,
} from "@/lib/action-result";
import { toMinorUnits } from "@/lib/domain/money";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";
import { friendlyDbError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

import {
  subscriptionIdSchema,
  type SubscriptionInput,
  subscriptionSchema,
} from "./schema";

const NO_PERMISSION =
  "You can view this household's subscriptions but not change them. Ask an admin for member access.";

/** Validated form values -> database columns. */
function toRow(input: SubscriptionInput) {
  return {
    name: input.name,
    // The schema already checked this converts, so the fallback never runs.
    amount_minor: toMinorUnits(input.amount, input.currency) ?? 0,
    currency: input.currency,
    billing_cycle: input.billingCycle,
    next_renewal_date: input.nextRenewalDate,
    category: input.category,
    person_id: input.personId,
    payment_method_label: input.paymentMethodLabel,
    is_active: input.isActive,
    reminders_enabled: input.remindersEnabled,
    notes: input.notes,
  };
}

function revalidate() {
  revalidatePath(routes.subscriptions);
  revalidatePath(routes.dashboard);
}

export async function createSubscription(
  input: unknown,
): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase
    .from("subscriptions")
    .insert({ ...toRow(parsed.data), household_id: household.id });

  if (error) return failure(friendlyDbError(error, "createSubscription"));

  revalidate();
  redirect(`${routes.subscriptions}?saved=created`);
}

export async function updateSubscription(
  id: unknown,
  input: unknown,
): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const subscriptionId = subscriptionIdSchema.safeParse(id);
  if (!subscriptionId.success) {
    return failure("That subscription could not be found.");
  }

  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .update(toRow(parsed.data))
    .eq("id", subscriptionId.data)
    .eq("household_id", household.id)
    .select("id");

  if (error) return failure(friendlyDbError(error, "updateSubscription"));
  // RLS hides rows you may not change: no rows means not found or not allowed.
  if (data.length === 0)
    return failure("That subscription could not be found.");

  revalidate();
  redirect(`${routes.subscriptions}?saved=updated`);
}

export async function deleteSubscription(id: unknown): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const subscriptionId = subscriptionIdSchema.safeParse(id);
  if (!subscriptionId.success) {
    return failure("That subscription could not be found.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .delete()
    .eq("id", subscriptionId.data)
    .eq("household_id", household.id)
    .select("id");

  if (error) return failure(friendlyDbError(error, "deleteSubscription"));
  if (data.length === 0)
    return failure("That subscription could not be found.");

  revalidate();
  return { ok: true, message: "Subscription deleted." };
}
