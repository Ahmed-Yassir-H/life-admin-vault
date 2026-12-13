"use client";

import { Loader2, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { statusLabel } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { DOCUMENT_TYPE_META, DOCUMENT_TYPES } from "../constants";
import { type DocumentFilters as Filters, STATUS_FILTERS } from "../filters";

const ALL = "all";

/**
 * Search box and filters. They live in the URL (?q=...&status=...), so a
 * filtered list survives a refresh, can be bookmarked, and the server does
 * the filtering. Typing is debounced so we do not reload on every key.
 */
export function DocumentFilters({
  filters,
  people,
}: {
  filters: Filters;
  people: { id: string; display_name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q ?? "");

  // Keep the box in step when the URL changes from outside (the "Clear
  // filters" link, back button), without fighting the user while they type.
  const urlQuery = filters.q ?? "";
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

  // Debounce the search box: update the URL 300 ms after typing stops.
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

  const active = Boolean(
    filters.q || filters.person || filters.type || filters.status,
  );

  return (
    <div
      role="search"
      aria-label="Search and filter documents"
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
          placeholder="Search name, person or last 4 digits"
          aria-label="Search documents"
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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
        <Select
          value={filters.person ?? ALL}
          onValueChange={(v) => update({ person: v })}
        >
          <SelectTrigger
            aria-label="Filter by person"
            className="w-full lg:w-40"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Everyone</SelectItem>
            {people.map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {person.display_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.type ?? ALL}
          onValueChange={(v) => update({ type: v })}
        >
          <SelectTrigger aria-label="Filter by type" className="w-full lg:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All types</SelectItem>
            {DOCUMENT_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {DOCUMENT_TYPE_META[type].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.status ?? ALL}
          onValueChange={(v) => update({ status: v })}
        >
          <SelectTrigger
            aria-label="Filter by status"
            className="col-span-2 w-full sm:col-span-1 lg:w-40"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any status</SelectItem>
            {STATUS_FILTERS.map((status) => (
              <SelectItem key={status} value={status}>
                {statusLabel(status)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {active && (
        <Button
          type="button"
          variant="ghost"
          className="w-fit"
          onClick={() => {
            setQuery("");
            update({
              q: undefined,
              person: undefined,
              type: undefined,
              status: undefined,
            });
          }}
        >
          <X aria-hidden /> Clear
        </Button>
      )}
    </div>
  );
}
