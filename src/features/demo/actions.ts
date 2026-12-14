"use server";

import { redirect } from "next/navigation";

import { failure, type ActionResult } from "@/lib/action-result";
import { serverEnv } from "@/lib/env/server";
import { routes } from "@/lib/routes";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { resetDemo } from "./reset-demo";

const UNAVAILABLE =
  "The demo is not available right now. Please try again later.";

/**
 * "Try the demo": signs the visitor in to the shared demo account.
 *
 * There is no demo password. The server asks Supabase for a one-time sign-in
 * link (nothing is emailed) and uses its token at once, which sets the normal
 * session cookies. So there is no shared password to leak, and nobody can
 * lock the demo by changing it.
 */
export async function startDemo(): Promise<ActionResult> {
  const email = serverEnv.DEMO_EMAIL;
  if (!email) return failure(UNAVAILABLE);

  const admin = createAdminClient();
  try {
    // First visit after a deploy (or after a failed nightly reset): build it.
    const { data: profile } = await admin
      .from("profiles")
      .select("id")
      .eq("email", email.toLowerCase())
      .maybeSingle();
    if (!profile) await resetDemo();
  } catch (error) {
    console.error("[demo] could not prepare the demo", error);
    return failure(UNAVAILABLE);
  }

  const { data, error } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  // Belt and braces: never hand out a session for a non-demo account.
  if (error || data.user.app_metadata?.demo !== true) {
    console.error("[demo] could not create a sign-in link", error?.code);
    return failure(UNAVAILABLE);
  }

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    type: "email",
    token_hash: data.properties.hashed_token,
  });
  if (verifyError) {
    console.error("[demo] sign-in failed", verifyError.code);
    return failure(UNAVAILABLE);
  }

  redirect(routes.dashboard);
}

/** "Create your own vault" from inside the demo: sign out, then sign up. */
export async function leaveDemo(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(routes.signup);
}
