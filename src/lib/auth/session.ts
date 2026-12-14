import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { routes } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string | null;
  /** The shared demo account. Set by the server (app_metadata), so users cannot fake it. */
  isDemo: boolean;
};

/**
 * Data Access Layer entry point: the ONE place that reads the session.
 *
 * `getClaims()` verifies the JWT signature, unlike `getSession()`, which only
 * reads the cookie and must not be trusted on the server. React's `cache()`
 * dedupes the call, so many components can ask for the user in one request
 * without extra work. Returns a narrow object, never the raw session.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) return null;

  const { claims } = data;
  const metadata = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const appMetadata = (claims.app_metadata ?? {}) as Record<string, unknown>;

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    fullName:
      typeof metadata.full_name === "string" && metadata.full_name.trim()
        ? metadata.full_name.trim()
        : null,
    isDemo: appMetadata.demo === true,
  };
});

/** Use in protected pages, layouts and Server Actions. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(routes.login);
  return user;
}
