import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { CurrencyTotal } from "@/lib/domain/costs";
import { formatMoney } from "@/lib/domain/money";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { CategoryBars } from "./category-bars";

/**
 * Headline numbers as stat tiles (a single number is not a chart), plus the
 * category breakdown for ONE currency at a time. Other currencies are listed
 * as links that switch the view: amounts in different currencies are never
 * added together.
 */
export function CostSummary({
  totals,
  selected,
  activeCount,
  pausedCount,
  nextUp,
}: {
  totals: CurrencyTotal[];
  selected: CurrencyTotal;
  /** Counts and the next payment cover ALL currencies; only money is per currency. */
  activeCount: number;
  pausedCount: number;
  nextUp: { name: string; when: string } | null;
}) {
  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Subscription totals"
        className="grid grid-cols-2 gap-4 xl:grid-cols-4"
      >
        <StatTile
          label="Per month"
          value={formatMoney(selected.monthly, selected.currency)}
          hint={totals.length > 1 ? selected.currency : undefined}
        />
        <StatTile
          label="Per year"
          value={formatMoney(selected.yearly, selected.currency)}
        />
        <StatTile
          label="Active"
          value={String(activeCount)}
          hint={pausedCount > 0 ? `${pausedCount} paused` : undefined}
        />
        <StatTile
          label="Next payment"
          value={nextUp?.name ?? "None"}
          hint={nextUp?.when}
          small
        />
      </section>

      {totals.length > 1 && (
        <nav
          aria-label="Choose a currency"
          className="flex flex-wrap items-center gap-2 text-sm"
        >
          <span className="text-muted-foreground">
            Totals are kept per currency:
          </span>
          {totals.map((t) => {
            const current = t.currency === selected.currency;
            return (
              <Link
                key={t.currency}
                href={`${routes.subscriptions}?currency=${t.currency}`}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 tabular-nums transition-colors hover:bg-muted",
                  current && "border-primary bg-primary/10 font-medium",
                )}
              >
                {t.currency} {formatMoney(t.monthly, t.currency)} / month
              </Link>
            );
          })}
        </nav>
      )}

      {selected.byCategory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Where the money goes</CardTitle>
            <CardDescription>
              Monthly cost by category, in {selected.currency}. Yearly and
              weekly plans are converted to a monthly amount.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryBars
              categories={selected.byCategory}
              totalMonthly={selected.monthly}
              currency={selected.currency}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatTile({
  label,
  value,
  hint,
  small,
}: {
  label: string;
  value: string;
  hint?: string;
  small?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        {/* Figures are never truncated: a cut-off total is a wrong total. */}
        <CardTitle
          className={cn(
            "tabular-nums",
            small
              ? "line-clamp-2 text-lg leading-snug"
              : "text-2xl break-all sm:text-3xl",
          )}
        >
          {value}
        </CardTitle>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </CardHeader>
    </Card>
  );
}
