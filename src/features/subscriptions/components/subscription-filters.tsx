"use client";

import { FilterBar } from "@/components/filters/filter-bar";

import { CATEGORY_META, SUBSCRIPTION_CATEGORIES } from "../constants";
import type { SubscriptionFilters as Filters } from "../filters";

export function SubscriptionFilters({
  filters,
  people,
}: {
  filters: Filters;
  people: { id: string; display_name: string }[];
}) {
  return (
    <FilterBar
      label="Search subscriptions"
      searchPlaceholder="Search name, category, person or card"
      query={filters.q}
      selects={[
        {
          param: "person",
          label: "Filter by person",
          allLabel: "Everyone",
          value: filters.person,
          options: people.map((p) => ({ value: p.id, label: p.display_name })),
        },
        {
          param: "category",
          label: "Filter by category",
          allLabel: "All categories",
          value: filters.category,
          options: SUBSCRIPTION_CATEGORIES.map((category) => ({
            value: category,
            label: CATEGORY_META[category].label,
          })),
          className: "lg:w-44",
        },
        {
          param: "status",
          label: "Filter by status",
          allLabel: "Active and paused",
          value: filters.status,
          options: [
            { value: "active", label: "Active" },
            { value: "paused", label: "Paused" },
          ],
        },
      ]}
    />
  );
}
