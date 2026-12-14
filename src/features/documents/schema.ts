import { z } from "zod";

import { isCountryCode } from "@/lib/data/countries";
import { optionalDate, optionalText, text } from "@/lib/validation";

import { DOCUMENT_TYPES } from "./constants";

/**
 * Keeps only the last 4 letters/digits of a document number, upper-cased.
 * "123 456 789" -> "6789". Runs in the browser before the form is sent, so
 * the full number never leaves the user's device; the server runs it again.
 */
export function lastFour(raw: string): string | null {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return cleaned ? cleaned.slice(-4) : null;
}

// Shared helpers that accept both raw form values and already-cleaned
// values, because the server re-validates what the browser sends.
export const documentSchema = z
  .object({
    personId: z.uuid("Choose who this document belongs to"),
    type: z.enum(DOCUMENT_TYPES, "Choose a document type"),
    title: z
      .string()
      .trim()
      .min(1, "Give the document a name")
      .max(100, "Use 100 characters or fewer"),
    documentNumber: text
      .refine((v) => v.length <= 40, "That number is too long")
      .transform(lastFour),
    issuingCountry: text
      .transform((v) => v.toUpperCase())
      .refine(
        (v) => v === "" || isCountryCode(v),
        "Choose a country from the list",
      )
      .transform((v) => (v === "" ? null : v)),
    issueDate: optionalDate,
    expiryDate: optionalDate,
    notes: optionalText(2000, "Use 2000 characters or fewer"),
    remindersEnabled: z.boolean(),
  })
  .refine((v) => !v.issueDate || !v.expiryDate || v.expiryDate >= v.issueDate, {
    path: ["expiryDate"],
    message: "Expiry date cannot be before the issue date",
  });

/** What the form fields hold (all strings). */
export type DocumentFormValues = z.input<typeof documentSchema>;
/** What the server receives after validation (nulls, last 4 only). */
export type DocumentInput = z.output<typeof documentSchema>;

export const documentIdSchema = z.uuid();
