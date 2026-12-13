import { type NextRequest, NextResponse } from "next/server";

import { routes } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

/**
 * Clears the session cookies when the signed-in account no longer exists
 * (for example after it was deleted). Server Components cannot change
 * cookies, so they redirect here and this Route Handler does it.
 *
 * Signing out is harmless, so this is a GET: at worst a malicious link logs
 * someone out, and it reveals nothing.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  // "local" only clears this browser; the account is gone anyway.
  await supabase.auth.signOut({ scope: "local" });

  const url = new URL(routes.login, request.url);
  url.searchParams.set("error", "session_ended");
  const response = NextResponse.redirect(url);

  // Belt and braces: drop any Supabase auth cookie that is still present.
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.startsWith("sb-")) response.cookies.delete(cookie.name);
  }
  return response;
}
