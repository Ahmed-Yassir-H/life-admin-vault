import "server-only";

import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function getSettingsData() {
  const user = await requireUser();
  const supabase = await createClient();

  const [profile, settings, outbox] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email, timezone")
      .eq("id", user.id)
      .single(),
    supabase
      .from("reminder_settings")
      .select("email_enabled, document_offsets, subscription_offsets")
      .eq("user_id", user.id)
      .single(),
    // RLS: each person only ever sees their own reminder history.
    supabase
      .from("reminder_log")
      .select(
        "id, subject, status, offset_days, due_date, created_at, sent_at, error",
      )
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  if (profile.error || settings.error || outbox.error) {
    throw new Error("Could not load your settings.");
  }

  return {
    profile: profile.data,
    settings: settings.data,
    outbox: outbox.data,
  };
}

export type SettingsData = Awaited<ReturnType<typeof getSettingsData>>;
