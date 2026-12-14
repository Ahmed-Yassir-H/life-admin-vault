import { CreditCard, FileText } from "lucide-react";
import Link from "next/link";

import { PersonChip } from "@/components/person-chip";
import { inDays } from "@/lib/domain/reminders";
import { groupByMonth, type TimelineEvent } from "@/lib/domain/timeline";
import { cn } from "@/lib/utils";

// Fixed locale and UTC: server and browser print the same text (no
// hydration mismatch, see Dev Pattern "Fix - Hydration mismatch").
const monthName = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const weekday = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  timeZone: "UTC",
});

/**
 * The next 90 days as a list grouped by month. A list, not a chart: each
 * row needs its name, person and date, and must be clickable.
 */
export function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="flex flex-col gap-6">
      {groupByMonth(events).map(([month, monthEvents]) => (
        <li key={month}>
          <h3 className="mb-2 text-sm font-medium text-muted-foreground">
            {monthName.format(new Date(`${month}-01T00:00:00Z`))}
          </h3>
          <ol className="flex flex-col divide-y rounded-xl border bg-card">
            {monthEvents.map((event) => {
              const date = new Date(`${event.date}T00:00:00Z`);
              const Icon = event.kind === "document" ? FileText : CreditCard;
              const urgent = event.daysLeft <= 7;
              return (
                <li key={event.id}>
                  <Link
                    href={event.href}
                    className="flex items-center gap-3 p-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                  >
                    <span
                      className={cn(
                        "flex w-11 shrink-0 flex-col items-center rounded-lg border py-1 leading-tight",
                        urgent && "border-amber-500/50 bg-amber-500/10",
                      )}
                    >
                      <span className="text-[10px] text-muted-foreground uppercase">
                        {weekday.format(date)}
                      </span>
                      <span className="text-base font-semibold tabular-nums">
                        {date.getUTCDate()}
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="truncate font-medium">
                          {event.title}
                        </span>
                        {event.person && (
                          <PersonChip
                            name={event.person.display_name}
                            color={event.person.color}
                          />
                        )}
                      </div>
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Icon className="size-3.5" aria-hidden />
                        {event.kind === "document" ? "Expires" : "Renews"}{" "}
                        {inDays(event.daysLeft)}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        </li>
      ))}
    </ol>
  );
}
