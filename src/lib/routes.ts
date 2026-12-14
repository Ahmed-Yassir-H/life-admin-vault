/** Central list of routes, so redirects and nav links never drift apart. */
export const routes = {
  home: "/",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  authConfirm: "/auth/confirm",
  sessionEnded: "/auth/session-ended",
  dashboard: "/dashboard",
  documents: "/documents",
  subscriptions: "/subscriptions",
  household: "/household",
  settings: "/settings",
  welcome: "/welcome",
  invite: "/invite",
} as const;

/** Pages that need a signed-in user. */
export const protectedPrefixes = [
  routes.dashboard,
  routes.documents,
  routes.subscriptions,
  routes.household,
  routes.settings,
  routes.welcome,
] as const;

/** Pages a signed-in user has no reason to see (they get sent to the dashboard). */
export const guestOnlyPaths = [
  routes.login,
  routes.signup,
  routes.forgotPassword,
] as const;

export function isProtectedPath(pathname: string): boolean {
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Only allow redirects to paths on this site. Without this check, a link like
 * /login?next=https://evil.example would send users to another site after
 * logging in (an "open redirect").
 */
export function safeRedirectPath(
  next: string | null | undefined,
  fallback: string = routes.dashboard,
): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  return next;
}
