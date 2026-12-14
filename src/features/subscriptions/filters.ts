import { z } from "zod";

import type { SubscriptionCategory } from "@/types/db";

import { CATEGORY_META, SUBSCRIPTION_CATEGORIES } from "./constants";

export const SUBSCRIPTION_STATUS_FILTERS = ["active", "paused"] as const;

/** URL filters, validated: anything invalid is ignored, never an error. */
export const subscriptionFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  person: z.uuid().optional().catch(undefined),
  category: z.enum(SUBSCRIPTION_CATEGORIES).optional().catch(undefined),
  status: z.enum(SUBSCRIPTION_STATUS_FILTERS).optional().catch(undefined),
});

export type SubscriptionFilters = z.infer<typeof subscriptionFiltersSchema>;

export function parseSubscriptionFilters(
  searchParams: Record<string, string | string[] | undefined>,
): SubscriptionFilters {
  const first = (v: string | string[] | undefined) =>
    (Array.isArray(v) ? v[0] : v) || undefined;
  return subscriptionFiltersSchema.parse({
    q: first(searchParams.q),
    person: first(searchParams.person),
    category: first(searchParams.category),
    status: first(searchParams.status),
  });
}

export function hasActiveSubscriptionFilters(filters: SubscriptionFilters) {
  return Boolean(
    filters.q || filters.person || filters.category || filters.status,
  );
}

type Filterable = {
  name: string;
  category: SubscriptionCategory;
  payment_method_label: string | null;
  is_active: boolean;
  person: { id: string; display_name: string } | null;
};

const normalise = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Search matches the name, category, payment label and person. */
export function filterSubscriptions<T extends Filterable>(
  subscriptions: T[],
  filters: SubscriptionFilters,
): T[] {
  const words = filters.q
    ? normalise(filters.q).split(/\s+/).filter(Boolean)
    : [];

  return subscriptions.filter((sub) => {
    if (filters.person && sub.person?.id !== filters.person) return false;
    if (filters.category && sub.category !== filters.category) return false;
    if (filters.status === "active" && !sub.is_active) return false;
    if (filters.status === "paused" && sub.is_active) return false;
    if (words.length === 0) return true;

    const haystack = normalise(
      [
        sub.name,
        CATEGORY_META[sub.category].label,
        sub.payment_method_label,
        sub.person?.display_name,
      ]
        .filter(Boolean)
        .join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
}
