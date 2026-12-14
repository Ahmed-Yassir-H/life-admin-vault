"use server";

import { redirect } from "next/navigation";

import { removeHouseholdPhotos } from "@/features/documents/photos/cleanup";
import { failure, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { demoLocked } from "@/lib/demo";
import { routes } from "@/lib/routes";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Permanently deletes the signed-in account.
 *
 *  - Households you own where you are the only member are deleted, with
 *    every document, photo and subscription in them.
 *  - If you own a household that other people use, nothing is deleted: make
 *    someone else the owner (or delete the household) first, so nobody
 *    loses shared data without warning.
 *  - In households you merely belong to, your membership goes. Your person
 *    row stays as a dependent, so documents filed under your name are kept
 *    for the others.
 *
 * The auth user is deleted last; the database cascades remove your profile,
 * memberships, reminder settings and reminder history.
 */
export async function deleteAccount(
  confirmEmail: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const locked = demoLocked(user);
  if (locked) return locked;

  if (
    typeof confirmEmail !== "string" ||
    confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()
  ) {
    return failure("Type your email address exactly to confirm.");
  }

  // Admin client: we need to see every member of the households you own,
  // and to delete the auth user. The user was checked above.
  const admin = createAdminClient();

  const { data: owned, error: ownedError } = await admin
    .from("household_members")
    .select("household_id, household:households (name)")
    .eq("user_id", user.id)
    .eq("role", "owner");
  if (ownedError)
    return failure("We could not delete your account. Please try again.");

  const householdIds = owned.map((m) => m.household_id);
  if (householdIds.length > 0) {
    const { data: others, error } = await admin
      .from("household_members")
      .select("household_id")
      .in("household_id", householdIds)
      .neq("user_id", user.id);
    if (error)
      return failure("We could not delete your account. Please try again.");

    const shared = owned.find((m) =>
      others.some((o) => o.household_id === m.household_id),
    );
    if (shared) {
      return failure(
        `You own ${shared.household?.name ?? "a household"}, which other people use. Make someone else the owner, or delete that household, first.`,
      );
    }
  }

  for (const householdId of householdIds) {
    await removeHouseholdPhotos(admin, householdId);
  }
  if (householdIds.length > 0) {
    const { error } = await admin
      .from("households")
      .delete()
      .in("id", householdIds);
    if (error)
      return failure("We could not delete your account. Please try again.");
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    console.error("[account] delete failed", deleteError.code);
    return failure("We could not delete your account. Please try again.");
  }

  // The session belongs to a user who no longer exists: clear the cookies.
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(`${routes.home}?saved=account_deleted`);
}
