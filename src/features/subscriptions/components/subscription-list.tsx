import { ChevronRight, PauseCircle } from "lucide-react";
import Link from "next/link";

import { PersonChip } from "@/components/person-chip";
import { Badge } from "@/components/ui/badge";
import { daysBetween, formatDate, type IsoDate } from "@/lib/domain/dates";
import { formatMoney } from "@/lib/domain/money";
import { nextRenewal } from "@/lib/domain/renewal";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { CATEGORY_META, CYCLE_META } from "../constants";
import type { SubscriptionRow } from "../queries";

export function describeRenewal(date: IsoDate, today: IsoDate): string {
  const days = daysBetween(today, date);
  if (days === 0) return "Renews today";
  if (days === 1) return "Renews tomorrow";
  if (days <= 30) return `Renews in ${days} days`;
  return `Renews ${formatDate(date)}`;
}

/** Adds the real next payment date and sorts: soonest first, paused last. */
export function withNextRenewal(rows: SubscriptionRow[], today: IsoDate) {
  return rows
    .map((row) => ({
      ...row,
      renewsOn: nextRenewal(row.next_renewal_date, row.billing_cycle, today),
    }))
    .sort(
      (a, b) =>
        Number(b.is_active) - Number(a.is_active) ||
        a.renewsOn.localeCompare(b.renewsOn),
    );
}

export function SubscriptionList({
  subscriptions,
  today,
  editable,
}: {
  subscriptions: ReturnType<typeof withNextRenewal>;
  today: IsoDate;
  editable: boolean;
}) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {subscriptions.map((sub) => {
        const { label, icon: Icon } = CATEGORY_META[sub.category];
        const soon = sub.is_active && daysBetween(today, sub.renewsOn) <= 3;
        const content = (
          <>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Icon className="size-5 text-primary" aria-hidden />
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate font-medium">{sub.name}</span>
                {sub.person && (
                  <PersonChip
                    name={sub.person.display_name}
                    color={sub.person.color}
                  />
                )}
                {!sub.is_active && (
                  <Badge variant="secondary">
                    <PauseCircle aria-hidden /> Paused
                  </Badge>
                )}
              </div>
              <p className="truncate text-sm text-muted-foreground">
                {label}
                {sub.payment_method_label && <> · {sub.payment_method_label}</>}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
              <span className="text-sm font-medium tabular-nums">
                {formatMoney(sub.amount_minor, sub.currency)}
                <span className="font-normal text-muted-foreground">
                  {" "}
                  / {CYCLE_META[sub.billing_cycle].per}
                </span>
              </span>
              {sub.is_active && (
                <span
                  className={cn(
                    "text-xs",
                    soon
                      ? "font-medium text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {describeRenewal(sub.renewsOn, today)}
                </span>
              )}
            </div>
            {editable && (
              <ChevronRight
                className="hidden size-4 shrink-0 text-muted-foreground sm:block"
                aria-hidden
              />
            )}
          </>
        );

        return (
          <li key={sub.id} className={cn(!sub.is_active && "opacity-70")}>
            {editable ? (
              <Link
                href={`${routes.subscriptions}/${sub.id}/edit`}
                className="flex items-center gap-4 p-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                aria-label={`Edit ${sub.name}`}
              >
                {content}
              </Link>
            ) : (
              <div className="flex items-center gap-4 p-4">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
