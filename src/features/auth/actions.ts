"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

import {
  type ActionResult,
  failure,
  validationFailed,
} from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { demoLocked, isDemoEmail } from "@/lib/demo";
import { publicEnv } from "@/lib/env/public";
import { routes, safeRedirectPath } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
} from "./schema";

/**
 * Links in emails point at our confirm route. We build them from the
 * configured site URL, never from the request's Host header, which an
 * attacker could spoof to make reset links point at their own site.
 */
function confirmUrl(next: string) {
  const url = new URL(routes.authConfirm, publicEnv.NEXT_PUBLIC_SITE_URL);
  url.searchParams.set("next", next);
  return url.toString();
}

const SERVICE_DOWN =
  "We could not reach the sign in service. Please try again in a moment.";

/** Network failures and 5xx errors are our problem, not the user's input. */
function isServiceError(error: AuthError) {
  return (
    error.name === "AuthRetryableFetchError" ||
    !error.status ||
    error.status >= 500
  );
}

export async function signIn(
  input: unknown,
  next?: string | null,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (isServiceError(error)) {
      console.error("signIn failed", {
        code: error.code,
        status: error.status,
      });
      return failure(SERVICE_DOWN);
    }
    if (error.code === "email_not_confirmed") {
      return failure(
        "Please confirm your email first. Check your inbox for the link we sent.",
      );
    }
    // Same message for "no such user" and "wrong password", so the form
    // cannot be used to find out who has an account.
    return failure("Invalid email or password.");
  }

  redirect(safeRedirectPath(next));
}

export async function signUp(
  input: unknown,
  next?: string | null,
): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const { fullName, email, password } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      // After confirming, continue where they were going (e.g. an invite).
      emailRedirectTo: confirmUrl(safeRedirectPath(next)),
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return failure("That password is too easy to guess. Try a longer one.");
    }
    if (isServiceError(error)) {
      console.error("signUp failed", {
        code: error.code,
        status: error.status,
      });
      return failure(SERVICE_DOWN);
    }
    if (error.code === "over_email_send_rate_limit") {
      return failure("Too many attempts. Please wait a minute and try again.");
    }
    console.error("signUp failed", { code: error.code, status: error.status });
    return failure("We could not create your account. Please try again.");
  }

  // If email confirmation is switched off, Supabase signs the user in at once.
  if (data.session) redirect(safeRedirectPath(next));

  return {
    ok: true,
    message: "Check your email for a link to confirm your account.",
  };
}

/** Signs out; `next` lets the user come back (e.g. to an invite) after signing in again. */
export async function signOut(next?: string | null): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const after = next ? safeRedirectPath(next, "") : "";
  redirect(
    after ? `${routes.login}?next=${encodeURIComponent(after)}` : routes.login,
  );
}

export async function requestPasswordReset(
  input: unknown,
): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  // The demo account never gets email (its address is not a real inbox).
  // Same answer as always, so the form does not reveal anything.
  const { error } = isDemoEmail(parsed.data.email)
    ? { error: null }
    : await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: confirmUrl(routes.resetPassword),
      });

  if (error) {
    // Log for us, but answer the same way so the form does not reveal accounts.
    console.error("resetPasswordForEmail failed", {
      code: error.code,
      status: error.status,
    });
  }

  return {
    ok: true,
    message:
      "If an account exists for that email, we have sent a link to reset the password.",
  };
}

export async function updatePassword(input: unknown): Promise<ActionResult> {
  const locked = demoLocked(await requireUser());
  if (locked) return locked;

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    if (error.code === "same_password") {
      return failure("Your new password must be different from the old one.");
    }
    if (error.code === "weak_password") {
      return failure("That password is too easy to guess. Try a longer one.");
    }
    console.error("updateUser failed", {
      code: error.code,
      status: error.status,
    });
    return failure("We could not update your password. Please try again.");
  }

  return { ok: true, message: "Your password has been updated." };
}
