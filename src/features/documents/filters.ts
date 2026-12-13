import { z } from "zod";

import { countryName } from "@/lib/data/countries";
import type { ExpiryStatus } from "@/lib/domain/status";
import type { DocumentType } from "@/types/db";

import { DOCUMENT_TYPE_META, DOCUMENT_TYPES } from "./constants";

export const STATUS_FILTERS = [
  "expired",
  "expiring_soon",
  "valid",
  "no_expiry",
] as const satisfies readonly ExpiryStatus[];

/**
 * Filters come from the URL, which anyone can edit, so they are validated.
 * An invalid value is simply ignored (`.catch`) instead of breaking the page.
 */
export const documentFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  person: z.uuid().optional().catch(undefined),
  type: z.enum(DOCUMENT_TYPES).optional().catch(undefined),
  status: z.enum(STATUS_FILTERS).optional().catch(undefined),
});

export type DocumentFilters = z.infer<typeof documentFiltersSchema>;

export function parseDocumentFilters(
  searchParams: Record<string, string | string[] | undefined>,
): DocumentFilters {
  const first = (v: string | string[] | undefined) =>
    Array.isArray(v) ? v[0] : v;
  return documentFiltersSchema.parse({
    q: first(searchParams.q) || undefined,
    person: first(searchParams.person) || undefined,
    type: first(searchParams.type) || undefined,
    status: first(searchParams.status) || undefined,
  });
}

export function hasActiveFilters(filters: DocumentFilters) {
  return Boolean(filters.q || filters.person || filters.type || filters.status);
}

type FilterableDocument = {
  title: string;
  type: DocumentType;
  number_last4: string | null;
  issuing_country: string | null;
  status: ExpiryStatus;
  person: { id: string; display_name: string } | null;
};

const normalise = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Search matches the name, the person, the type ("passport"), the last 4
 * digits and the country. Every word typed must match somewhere, so
 * "sam passport" finds Sam's passport but not Sam's licence.
 */
export function filterDocuments<T extends FilterableDocument>(
  documents: T[],
  filters: DocumentFilters,
): T[] {
  const words = filters.q
    ? normalise(filters.q).split(/\s+/).filter(Boolean)
    : [];

  return documents.filter((doc) => {
    if (filters.person && doc.person?.id !== filters.person) return false;
    if (filters.type && doc.type !== filters.type) return false;
    if (filters.status && doc.status !== filters.status) return false;
    if (words.length === 0) return true;

    const haystack = normalise(
      [
        doc.title,
        doc.person?.display_name,
        DOCUMENT_TYPE_META[doc.type].label,
        doc.number_last4,
        doc.issuing_country && countryName(doc.issuing_country),
      ]
        .filter(Boolean)
        .join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
}
