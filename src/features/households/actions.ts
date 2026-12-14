"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  type ActionResult,
  failure,
  validationFailed,
} from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { demoLocked } from "@/lib/demo";
import { removeHouseholdPhotos } from "@/features/documents/photos/cleanup";
import { canEdit, canManage } from "@/lib/domain/roles";
import { sendEmail } from "@/lib/email/send";
import { inviteEmail } from "@/lib/email/templates";
import { publicEnv } from "@/lib/env/public";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";
import { friendlyDbError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

import {
  dependentSchema,
  householdSettingsSchema,
  inviteSchema,
  inviteTokenSchema,
  roleChangeSchema,
} from "./schema";

/** Error codes raised by our database functions, in plain English. */
const RPC_MESSAGES: Record<string, string> = {
  invite_invalid: "This invite link is no longer valid. Ask for a new one.",
  invite_expired: "This invite has expired. Ask for a new one.",
  invite_email_mismatch:
    "This invite was sent to a different email address. Sign in with that address to accept it.",
  already_member: "You are already a member of this household.",
  forbidden: "Only the owner of the household can do that.",
  use_transfer_ownership: "Use “Make owner” to hand the household over.",
  cannot_change_own_role: "You cannot change your own role.",
  member_not_found: "That person is no longer a member of this household.",
  already_owner: "You are already the owner.",
  household_limit_reached: "You can own up to 10 households.",
  invalid_name: "Give the household a name.",
};

function rpcFailure(error: PostgrestError, context: string) {
  return failure(
    RPC_MESSAGES[error.message] ?? friendlyDbError(error, context),
  );
}

/** Everything on every page depends on the active household. */
function revalidateAll() {
  revalidatePath("/", "layout");
}

const INVITES_PER_HOUR = 10;
const MAX_OPEN_INVITES = 20;

// ---------------------------------------------------------------------------
// Switching and creating households
// ---------------------------------------------------------------------------

export async function switchHousehold(
  householdId: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const id = z.uuid().safeParse(householdId);
  if (!id.success) return failure("That household could not be found.");

  const supabase = await createClient();
  // The RLS policy only allows households the user is a member of.
  const { error } = await supabase
    .from("profiles")
    .update({ active_household_id: id.data })
    .eq("id", user.id);
  if (error) return failure(friendlyDbError(error, "switchHousehold"));

  revalidateAll();
  return { ok: true };
}

export async function createHousehold(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = householdSettingsSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  // One database function creates the household, the owner membership and
  // the "Me" person together, and makes it the active household.
  const { error } = await supabase.rpc("create_household", {
    p_name: parsed.data.name,
    p_base_currency: parsed.data.baseCurrency,
  });
  if (error) return rpcFailure(error, "createHousehold");

  revalidateAll();
  redirect(`${routes.household}?saved=created`);
}

// ---------------------------------------------------------------------------
// Household settings
// ---------------------------------------------------------------------------

export async function updateHouseholdSettings(
  input: unknown,
): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canManage(household.role)) {
    return failure("Only admins and the owner can change household settings.");
  }
  const parsed = householdSettingsSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("households")
    .update({ name: parsed.data.name, base_currency: parsed.data.baseCurrency })
    .eq("id", household.id)
    .select("id");
  if (error) return failure(friendlyDbError(error, "updateHouseholdSettings"));
  if (data.length === 0) return failure("You cannot change this household.");

  revalidateAll();
  return { ok: true, message: "Household updated." };
}

export async function deleteHousehold(
  confirmName: unknown,
): Promise<ActionResult> {
  const locked = demoLocked(await requireUser());
  if (locked) return locked;
  const household = await getActiveHousehold();
  if (household.role !== "owner") {
    return failure("Only the owner can delete the household.");
  }
  // Typing the name prevents deleting the wrong household by accident.
  if (
    typeof confirmName !== "string" ||
    confirmName.trim() !== household.name
  ) {
    return failure("Type the household name exactly to confirm.");
  }

  const supabase = await createClient();

  await removeHouseholdPhotos(supabase, household.id);

  const { data, error } = await supabase
    .from("households")
    .delete()
    .eq("id", household.id)
    .select("id");
  if (error) return failure(friendlyDbError(error, "deleteHousehold"));
  if (data.length === 0) return failure("You cannot delete this household.");

  revalidateAll();
  // getActiveHousehold falls back to another household, or sends the user
  // to the welcome page if this was their only one.
  redirect(`${routes.dashboard}?saved=household_deleted`);
}

// ---------------------------------------------------------------------------
// Invites
// ---------------------------------------------------------------------------

/**
 * Creates an invite and returns the link ONCE. Only a SHA-256 hash of the
 * token is stored, so nobody (not even us, or someone with a copy of the
 * database) can rebuild the link later. Lost it? Revoke and invite again.
 */
export async function createInvite(
  input: unknown,
): Promise<ActionResult<{ link: string; email: string; emailed: boolean }>> {
  const locked = demoLocked(await requireUser());
  if (locked) return locked;
  const user = await requireUser();
  const household = await getActiveHousehold();
  if (!canManage(household.role)) {
    return failure("Only admins and the owner can invite people.");
  }

  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);
  const { email, role } = parsed.data;
  if (role === "admin" && household.role !== "owner") {
    return failure("Only the owner can invite another admin.");
  }

  const supabase = await createClient();

  // Already in the household?
  const { data: members } = await supabase
    .from("household_members")
    .select("profile:profiles (email)")
    .eq("household_id", household.id);
  if (members?.some((m) => m.profile?.email.toLowerCase() === email)) {
    return failure("That person is already a member of this household.");
  }

  // Abuse limits, counted in the database so they hold across serverless
  // instances (idea from Dev Pattern "API - Durable rate limit").
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const [recent, open] = await Promise.all([
    supabase
      .from("household_invites")
      .select("id", { count: "exact", head: true })
      .eq("invited_by", user.id)
      .gte("created_at", hourAgo),
    supabase
      .from("household_invites")
      .select("id", { count: "exact", head: true })
      .eq("household_id", household.id)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString()),
  ]);
  if ((recent.count ?? 0) >= INVITES_PER_HOUR) {
    return failure("You have sent a lot of invites. Please wait an hour.");
  }
  if ((open.count ?? 0) >= MAX_OPEN_INVITES) {
    return failure("Too many open invites. Revoke some unused ones first.");
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");

  const { error } = await supabase.from("household_invites").insert({
    household_id: household.id,
    email,
    role,
    token_hash: tokenHash,
  });
  if (error?.code === "23505") {
    return failure(
      "There is already an open invite for that email. Revoke it to create a new link.",
    );
  }
  if (error) return failure(friendlyDbError(error, "createInvite"));

  revalidatePath(routes.household);
  const link = new URL(
    `/invite/${token}`,
    publicEnv.NEXT_PUBLIC_SITE_URL,
  ).toString();

  // Email the link. If email is not set up (or fails), the person who
  // invited can still copy the link from the screen, so this never blocks.
  const message = inviteEmail({
    inviterName: user.fullName ?? user.email,
    householdName: household.name,
    role,
    link,
  });
  const sent = await sendEmail({ to: email, ...message });
  if (sent.status === "failed") {
    console.error("[invite] email failed", { household: household.id });
  }

  return { ok: true, data: { link, email, emailed: sent.status === "sent" } };
}

export async function revokeInvite(inviteId: unknown): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canManage(household.role))
    return failure("Only admins can revoke invites.");
  const id = z.uuid().safeParse(inviteId);
  if (!id.success) return failure("That invite could not be found.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("household_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id.data)
    .eq("household_id", household.id)
    .select("id");
  if (error) return failure(friendlyDbError(error, "revokeInvite"));
  if (data.length === 0) return failure("That invite could not be found.");

  revalidatePath(routes.household);
  return { ok: true, message: "Invite revoked. The link no longer works." };
}

export async function acceptInvite(token: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = inviteTokenSchema.safeParse(token);
  if (!parsed.success) return failure(RPC_MESSAGES.invite_invalid!);

  const supabase = await createClient();
  // The database checks the token hash, expiry, and that the invite was sent
  // to the signed-in user's email, all in one locked transaction.
  const { error } = await supabase.rpc("accept_invite", {
    p_token: parsed.data,
  });
  if (error) return rpcFailure(error, "acceptInvite");

  revalidateAll();
  redirect(`${routes.household}?saved=joined`);
}

// ---------------------------------------------------------------------------
// Members and roles
// ---------------------------------------------------------------------------

export async function changeMemberRole(input: unknown): Promise<ActionResult> {
  const locked = demoLocked(await requireUser());
  if (locked) return locked;
  const household = await getActiveHousehold();
  const parsed = roleChangeSchema.safeParse(input);
  if (!parsed.success) return failure("Choose a valid role.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("change_member_role", {
    p_household_id: household.id,
    p_user_id: parsed.data.userId,
    p_role: parsed.data.role,
  });
  if (error) return rpcFailure(error, "changeMemberRole");

  revalidatePath(routes.household);
  return { ok: true, message: "Role updated." };
}

export async function transferOwnership(
  userId: unknown,
): Promise<ActionResult> {
  const locked = demoLocked(await requireUser());
  if (locked) return locked;
  const household = await getActiveHousehold();
  const id = z.uuid().safeParse(userId);
  if (!id.success) return failure("That person could not be found.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("transfer_ownership", {
    p_household_id: household.id,
    p_new_owner_id: id.data,
  });
  if (error) return rpcFailure(error, "transferOwnership");

  revalidateAll();
  return { ok: true, message: "Ownership transferred. You are now an admin." };
}

export async function removeMember(userId: unknown): Promise<ActionResult> {
  const locked = demoLocked(await requireUser());
  if (locked) return locked;
  const user = await requireUser();
  const household = await getActiveHousehold();
  const id = z.uuid().safeParse(userId);
  if (!id.success || id.data === user.id) {
    return failure("Use “Leave household” to remove yourself.");
  }

  const supabase = await createClient();
  // RLS decides: admins remove members and viewers; the owner removes anyone
  // but themselves.
  const { data, error } = await supabase
    .from("household_members")
    .delete()
    .eq("household_id", household.id)
    .eq("user_id", id.data)
    .select("user_id");
  if (error) return failure(friendlyDbError(error, "removeMember"));
  if (data.length === 0) return failure("You cannot remove that person.");

  revalidatePath(routes.household);
  return { ok: true, message: "Removed from the household." };
}

export async function leaveHousehold(): Promise<ActionResult> {
  const locked = demoLocked(await requireUser());
  if (locked) return locked;
  const user = await requireUser();
  const household = await getActiveHousehold();
  if (household.role === "owner") {
    return failure(
      "The owner cannot leave. Make someone else the owner first, or delete the household.",
    );
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("household_members")
    .delete()
    .eq("household_id", household.id)
    .eq("user_id", user.id);
  if (error) return failure(friendlyDbError(error, "leaveHousehold"));

  // Point the profile at nothing; the app then picks another household.
  await supabase
    .from("profiles")
    .update({ active_household_id: null })
    .eq("id", user.id);

  revalidateAll();
  redirect(`${routes.dashboard}?saved=left`);
}

// ---------------------------------------------------------------------------
// Dependents (people without an account, such as children)
// ---------------------------------------------------------------------------

export async function addDependent(input: unknown): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure("Viewers cannot add people.");
  const parsed = dependentSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.from("people").insert({
    household_id: household.id,
    display_name: parsed.data.displayName,
    relationship: parsed.data.relationship,
    color: parsed.data.color,
  });
  if (error) return failure(friendlyDbError(error, "addDependent"));

  revalidatePath(routes.household);
  return { ok: true, message: `${parsed.data.displayName} added.` };
}

export async function updateDependent(
  personId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure("Viewers cannot edit people.");
  const id = z.uuid().safeParse(personId);
  if (!id.success) return failure("That person could not be found.");
  const parsed = dependentSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("people")
    .update({
      display_name: parsed.data.displayName,
      relationship: parsed.data.relationship,
      color: parsed.data.color,
    })
    .eq("id", id.data)
    .eq("household_id", household.id)
    .select("id");
  if (error) return failure(friendlyDbError(error, "updateDependent"));
  if (data.length === 0) return failure("That person could not be found.");

  revalidateAll();
  return { ok: true, message: "Saved." };
}

export async function deleteDependent(
  personId: unknown,
): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canManage(household.role)) {
    return failure("Only admins and the owner can remove people.");
  }
  const id = z.uuid().safeParse(personId);
  if (!id.success) return failure("That person could not be found.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("people")
    .delete()
    .eq("id", id.data)
    .eq("household_id", household.id)
    .is("user_id", null)
    .select("id");

  // The database refuses while documents still belong to this person.
  if (error?.code === "23503") {
    return failure(
      "This person still has documents. Delete them, or move them to someone else first.",
    );
  }
  if (error) return failure(friendlyDbError(error, "deleteDependent"));
  if (data.length === 0) return failure("That person could not be found.");

  revalidatePath(routes.household);
  return { ok: true, message: "Removed." };
}
