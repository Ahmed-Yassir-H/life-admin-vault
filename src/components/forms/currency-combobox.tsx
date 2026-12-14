"use client";

import { useMemo } from "react";

import { type ComboGroup, SearchCombobox } from "./search-combobox";

const names = new Intl.DisplayNames(["en-GB"], { type: "currency" });

function label(code: string) {
  return `${code} · ${names.of(code) ?? code}`;
}

/**
 * Searchable currency picker: the common currencies first, then every ISO
 * currency the browser knows. Search by code ("sdg") or name ("pound").
 */
export function CurrencyCombobox({
  id,
  value,
  onChange,
  common,
  invalid,
}: {
  id?: string;
  value: string;
  onChange: (code: string) => void;
  common: string[];
  invalid?: boolean;
}) {
  const groups = useMemo<ComboGroup[]>(() => {
    const toOption = (code: string) => ({
      value: code,
      label: label(code),
      keywords: [code],
    });
    const rest = Intl.supportedValuesOf("currency")
      .filter((code) => !common.includes(code) && names.of(code) !== code)
      .map(toOption);
    return [
      { heading: "Common", options: common.map(toOption) },
      { heading: "All currencies", options: rest },
    ];
  }, [common]);

  return (
    <SearchCombobox
      id={id}
      value={value}
      onChange={onChange}
      groups={groups}
      placeholder="Choose a currency"
      searchPlaceholder="Type a currency or code…"
      emptyText="No currency found."
      invalid={invalid}
    />
  );
}
