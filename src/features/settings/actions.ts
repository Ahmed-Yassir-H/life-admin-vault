"use server";

import { revalidatePath } from "next/cache";

import {
  type ActionResult,
  failure,
  validationFailed,
} from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { routes } from "@/lib/routes";
import { friendlyDbError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

import { profileSchema, reminderSettingsSchema } from "./schema";

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, timezone: parsed.data.timezone })
    .eq("id", user.id);
  if (error) return failure(friendlyDbError(error, "updateProfile"));

  // The sidebar reads the name from the login token: refresh it too.
  await supabase.auth.updateUser({ data: { full_name: parsed.data.fullName } });

  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}

export async function updateReminderSettings(
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = reminderSettingsSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase
    .from("reminder_settings")
    .update({
      email_enabled: parsed.data.emailEnabled,
      document_offsets: parsed.data.documentOffsets,
      subscription_offsets: parsed.data.subscriptionOffsets,
    })
    .eq("user_id", user.id);
  if (error) return failure(friendlyDbError(error, "updateReminderSettings"));

  revalidatePath(routes.settings);
  return {
    ok: true,
    message: parsed.data.emailEnabled
      ? "Reminder settings saved."
      : "Reminder emails are off.",
  };
}
