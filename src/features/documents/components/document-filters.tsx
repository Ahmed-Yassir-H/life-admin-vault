"use client";

import { FilterBar } from "@/components/filters/filter-bar";
import { statusLabel } from "@/components/status-badge";

import { DOCUMENT_TYPE_META, DOCUMENT_TYPES } from "../constants";
import { type DocumentFilters as Filters, STATUS_FILTERS } from "../filters";

export function DocumentFilters({
  filters,
  people,
}: {
  filters: Filters;
  people: { id: string; display_name: string }[];
}) {
  return (
    <FilterBar
      label="Search documents"
      searchPlaceholder="Search name, person or last 4 digits"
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
          param: "type",
          label: "Filter by type",
          allLabel: "All types",
          value: filters.type,
          options: DOCUMENT_TYPES.map((type) => ({
            value: type,
            label: DOCUMENT_TYPE_META[type].label,
          })),
          className: "lg:w-44",
        },
        {
          param: "status",
          label: "Filter by status",
          allLabel: "Any status",
          value: filters.status,
          options: STATUS_FILTERS.map((status) => ({
            value: status,
            label: statusLabel(status),
          })),
        },
      ]}
    />
  );
}
