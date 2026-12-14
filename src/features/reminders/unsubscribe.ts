import "server-only";

import { verifyUnsubscribeToken } from "@/lib/email/unsubscribe";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Turns reminder emails off for a user, from a signed link (no login).
 * The admin client is needed because the person is usually not signed in;
 * the HMAC check above it is what authorises the change.
 */
export async function unsubscribeUser(
  userId: string,
  token: string,
): Promise<"done" | "invalid" | "error"> {
  if (!verifyUnsubscribeToken(userId, token)) return "invalid";

  const { error } = await createAdminClient()
    .from("reminder_settings")
    .update({ email_enabled: false })
    .eq("user_id", userId);

  if (error) {
    console.error("[unsubscribe] failed", { code: error.code });
    return "error";
  }
  return "done";
}
