import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { buildCsp, createNonce } from "@/lib/security/csp";
import { guestOnlyPaths, isProtectedPath, routes } from "@/lib/routes";

/**
 * Runs before every page request. It does three jobs:
 *
 * 1. Sets a strict, per-request Content Security Policy (nonce based).
 * 2. Refreshes the Supabase session cookie so users stay signed in.
 * 3. Sends signed-out users away from private pages (an optimistic check;
 *    every page and Server Action still verifies the user itself).
 */
export async function proxy(request: NextRequest) {
  const nonce = createNonce();
  const csp = buildCsp(nonce);

  // Next.js reads the nonce from the *request* CSP header while rendering.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("content-security-policy", csp);
  requestHeaders.set("x-nonce", nonce);

  let response = NextResponse.next({ request: { headers: requestHeaders } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // Make refreshed cookies visible to the page rendering this request...
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          requestHeaders.set("cookie", request.headers.get("cookie") ?? "");
          response = NextResponse.next({
            request: { headers: requestHeaders },
          });

          // ...and send them back to the browser.
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          // Supabase asks for no-cache headers so a CDN never stores a session.
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // getClaims() verifies the JWT signature. Do not run code between creating
  // the client and this call, or sessions can be logged out at random.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!isSignedIn && isProtectedPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = routes.login;
    url.search = "";
    url.searchParams.set("next", `${pathname}${search}`);
    return redirectWithCookies(url, response);
  }

  if (isSignedIn && (guestOnlyPaths as readonly string[]).includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = routes.dashboard;
    url.search = "";
    return redirectWithCookies(url, response);
  }

  response.headers.set("content-security-policy", csp);
  return response;
}

/** Redirect while keeping any refreshed session cookies. */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  redirect.headers.set("cache-control", "private, no-store");
  return redirect;
}

export const config = {
  // Skip API routes, Next.js internals and any file with an extension.
  matcher: ["/((?!api/|_next/static|_next/image|.*\\..*).*)"],
};
