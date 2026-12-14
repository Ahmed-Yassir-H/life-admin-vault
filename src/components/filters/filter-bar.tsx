"use client";

import { Loader2, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ALL = "all";

export type FilterSelect = {
  /** URL parameter, e.g. "status". */
  param: string;
  label: string;
  /** Text for "no filter", e.g. "Any status". */
  allLabel: string;
  value: string | undefined;
  options: { value: string; label: string }[];
  className?: string;
};

/**
 * Search box plus dropdown filters, shared by Documents and Subscriptions.
 *
 * Filters live in the URL (?q=...&status=...): a filtered list survives a
 * refresh, can be bookmarked or shared, and the SERVER does the filtering.
 * The search box is debounced, so the page reloads 300 ms after typing
 * stops rather than on every key.
 */
export function FilterBar({
  label,
  searchPlaceholder,
  query: urlQuery = "",
  selects,
}: {
  label: string;
  searchPlaceholder: string;
  query?: string;
  selects: FilterSelect[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(urlQuery);

  // Keep the box in step when the URL changes from outside (the "Clear
  // filters" link, back button), without fighting the user while they type.
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  if (urlQuery !== syncedQuery) {
    setSyncedQuery(urlQuery);
    if (query.trim() === syncedQuery || urlQuery === "") setQuery(urlQuery);
  }

  function update(changes: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value && value !== ALL) params.set(key, value);
      else params.delete(key);
    }
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (query.trim() === current) return;
    const timer = setTimeout(
      () => update({ q: query.trim() || undefined }),
      300,
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to typing
  }, [query]);

  const active = Boolean(urlQuery || selects.some((s) => s.value));

  return (
    <div
      role="search"
      aria-label={label}
      className="flex flex-col gap-2 lg:flex-row lg:items-center"
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={label}
          className="pr-8 pl-8"
          maxLength={100}
        />
        {isPending && (
          <Loader2
            className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-label="Updating results"
          />
        )}
      </div>

      <div
        className={cn(
          "grid grid-cols-2 gap-2 lg:flex",
          selects.length === 3 && "sm:grid-cols-3",
        )}
      >
        {selects.map((select, index) => (
          <Select
            key={select.param}
            value={select.value ?? ALL}
            onValueChange={(value) => update({ [select.param]: value })}
          >
            <SelectTrigger
              aria-label={select.label}
              className={cn(
                "w-full lg:w-40",
                // An odd last item spans the row on small screens.
                selects.length % 2 === 1 &&
                  index === selects.length - 1 &&
                  "col-span-2 sm:col-span-1",
                select.className,
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{select.allLabel}</SelectItem>
              {select.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
      </div>

      {active && (
        <Button
          type="button"
          variant="ghost"
          className="w-fit"
          onClick={() => {
            setQuery("");
            update(
              Object.fromEntries([
                ["q", undefined],
                ...selects.map((s) => [s.param, undefined]),
              ]),
            );
          }}
        >
          <X aria-hidden /> Clear
        </Button>
      )}
    </div>
  );
}
