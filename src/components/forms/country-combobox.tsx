"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { COUNTRY_CODES, countryName } from "@/lib/data/countries";
import { cn } from "@/lib/utils";

const NONE = "__none__";

const normalise = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Ranks countries for the search box: names that START with what you typed
 * come first ("sud" -> Sudan, South Sudan), then any word starting with it,
 * then anywhere in the name. The 2 and 3 letter codes also match ("gb").
 */
function countryFilter(value: string, search: string, keywords?: string[]) {
  const query = normalise(search.trim());
  if (!query) return 1;
  const name = normalise(value);
  if (name.startsWith(query)) return 1;
  if (keywords?.some((k) => normalise(k) === query)) return 0.9;
  if (name.split(/[\s&()-]+/).some((word) => word.startsWith(query))) {
    return 0.6;
  }
  return name.includes(query) ? 0.3 : 0;
}

/**
 * Searchable country picker. With about 250 countries, scrolling a plain
 * list is painful, especially on a phone: type a few letters instead.
 */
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
  const [open, setOpen] = useState(false);

  const countries = useMemo(
    () =>
      COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort(
        (a, b) => a.name.localeCompare(b.name),
      ),
    [],
  );

  const selected = value ? countryName(value) : null;

  function choose(code: string) {
    onChange(code === NONE ? "" : code);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className={cn(
            "w-full justify-between font-normal",
            !selected && "text-muted-foreground",
          )}
        >
          <span className="truncate">{selected ?? "Not specified"}</span>
          <ChevronsUpDown className="opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) min-w-64 p-0"
        align="start"
      >
        <Command filter={countryFilter}>
          <CommandInput placeholder="Type a country…" />
          <CommandList className="max-h-64">
            <CommandEmpty>No country found.</CommandEmpty>
            <CommandGroup>
              <CommandItem value="Not specified" onSelect={() => choose(NONE)}>
                <Check className={cn(value ? "opacity-0" : "opacity-100")} />
                Not specified
              </CommandItem>
              {countries.map(({ code, name }) => (
                <CommandItem
                  key={code}
                  value={name}
                  keywords={[code]}
                  onSelect={() => choose(code)}
                >
                  <Check
                    className={cn(value === code ? "opacity-100" : "opacity-0")}
                  />
                  {name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
