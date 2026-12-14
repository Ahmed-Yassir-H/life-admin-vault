import { z } from "zod";

import { isIsoDate } from "@/lib/domain/dates";

/**
 * Building blocks for form schemas that run TWICE: in the browser (instant
 * feedback) and again on the server (the real check). The browser sends its
 * CLEANED output, where empty fields are already null, so every optional
 * field must accept null as well as a string. Each feature has a "parse
 * twice" unit test that guards this.
 */

/** Any string (or null/undefined), trimmed. */
export const text = z
  .string()
  .nullish()
  .transform((v) => (v ?? "").trim());

/** "" -> null, otherwise a real calendar date (YYYY-MM-DD). */
export const optionalDate = text
  .refine((v) => v === "" || isIsoDate(v), "Enter a valid date")
  .transform((v) => (v === "" ? null : v));

/** "" -> null, otherwise text up to `max` characters. */
export const optionalText = (max: number, message: string) =>
  text
    .refine((v) => v.length <= max, message)
    .transform((v) => (v === "" ? null : v));

/** "" -> null, otherwise a UUID (for optional "who is this for" fields). */
export const optionalId = text
  .refine(
    (v) => v === "" || z.uuid().safeParse(v).success,
    "Choose from the list",
  )
  .transform((v) => (v === "" ? null : v));
