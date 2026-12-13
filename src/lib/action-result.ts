import type { z } from "zod";

/**
 * The shape every Server Action returns. Actions never throw raw errors to the
 * client: they return a friendly message (and per-field errors for forms),
 * while technical details are only logged on the server.
 */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export function validationFailed(error: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return {
    ok: false,
    error: "Please check the highlighted fields.",
    fieldErrors,
  };
}

export function failure(error: string): ActionResult<never> {
  return { ok: false, error };
}
