import "server-only";

import { failure, type ActionResult } from "@/lib/action-result";
import type { CurrentUser } from "@/lib/auth/session";
import { serverEnv } from "@/lib/env/server";

/**
 * Rules for the shared demo account.
 *
 * Everyone who clicks "Try the demo" shares one account, and it is rebuilt
 * every night. Visitors can add, edit and delete documents and
 * subscriptions freely. Anything that could lock other visitors out, reach
 * real people by email, or put a stranger's photo in front of the next
 * visitor is turned off here, on the server.
 */
export const DEMO_LOCKED_MESSAGE =
  "This is turned off in the shared demo. Create your own free vault to try it.";

/** Returns an error result for demo users, or null for everyone else. */
export function demoLocked(
  user: CurrentUser,
  message = DEMO_LOCKED_MESSAGE,
): ActionResult<never> | null {
  return user.isDemo ? failure(message) : null;
}

/** For signed-out flows (password reset), where only the email is known. */
export function isDemoEmail(email: string): boolean {
  return (
    !!serverEnv.DEMO_EMAIL &&
    email.trim().toLowerCase() === serverEnv.DEMO_EMAIL.toLowerCase()
  );
}

export const demoEnabled = () => Boolean(serverEnv.DEMO_EMAIL);
