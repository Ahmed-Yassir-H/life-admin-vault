"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";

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
import { cn } from "@/lib/utils";

export type ComboOption = {
  value: string;
  label: string;
  /** Extra search terms, such as a code ("GB", "GBP"). */
  keywords?: string[];
};

export type ComboGroup = { heading?: string; options: ComboOption[] };

const normalise = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Ranks results: labels that START with the search come first ("sud" ->
 * Sudan before South Sudan), then an exact code match, then any word that
 * starts with it, then anywhere in the label.
 */
export function rankOption(label: string, search: string, keywords?: string[]) {
  const query = normalise(search.trim());
  if (!query) return 1;
  const name = normalise(label);
  if (name.startsWith(query)) return 1;
  if (keywords?.some((k) => normalise(k) === query)) return 0.9;
  if (name.split(/[\s&()·-]+/).some((word) => word.startsWith(query))) {
    return 0.6;
  }
  return name.includes(query) ? 0.3 : 0;
}

/**
 * A select you can type into. Long lists (countries, currencies) are painful
 * to scroll, especially on a phone: type a few letters instead.
 */
export function SearchCombobox({
  id,
  value,
  onChange,
  groups,
  placeholder,
  searchPlaceholder,
  emptyText = "No results.",
  invalid,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  groups: ComboGroup[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText?: string;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = groups
    .flatMap((g) => g.options)
    .find((o) => o.value === value);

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
            !selected?.value && "text-muted-foreground",
          )}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronsUpDown className="opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) min-w-64 p-0"
        align="start"
      >
        <Command filter={rankOption}>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="max-h-64">
            <CommandEmpty>{emptyText}</CommandEmpty>
            {groups.map((group, index) => (
              <CommandGroup
                key={group.heading ?? index}
                heading={group.heading}
              >
                {group.options.map((option) => (
                  <CommandItem
                    key={option.value}
                    // cmdk filters on `value`, so it gets the visible label.
                    // Labels must be unique across all groups.
                    value={option.label}
                    keywords={option.keywords}
                    onSelect={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        value === option.value ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
