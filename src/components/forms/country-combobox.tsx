"use client";

import { useMemo } from "react";

import { COUNTRY_CODES, countryName } from "@/lib/data/countries";

import { type ComboGroup, SearchCombobox } from "./search-combobox";

/** Searchable country picker ("sud" -> Sudan, South Sudan; "gb" works too). */
export function CountryCombobox({
  id,
  value,
  onChange,
  invalid,
}: {
  id?: string;
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
}) {
  const groups = useMemo<ComboGroup[]>(
    () => [
      {
        options: [
          { value: "", label: "Not specified" },
          ...COUNTRY_CODES.map((code) => ({
            value: code,
            label: countryName(code),
            keywords: [code],
          })).sort((a, b) => a.label.localeCompare(b.label)),
        ],
      },
    ],
    [],
  );

  return (
    <SearchCombobox
      id={id}
      value={value}
      onChange={onChange}
      groups={groups}
      placeholder="Not specified"
      searchPlaceholder="Type a country…"
      emptyText="No country found."
      invalid={invalid}
    />
  );
}
