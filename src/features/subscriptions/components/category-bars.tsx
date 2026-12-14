"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { CategoryTotal } from "@/lib/domain/costs";
import { formatMoney } from "@/lib/domain/money";

import { CATEGORY_META } from "../constants";

/**
 * Monthly cost by category as RANKED HORIZONTAL BARS, one colour.
 *
 * Why not a donut: the reader wants to compare categories ("what costs me
 * most?"). Bars on one shared baseline are read far more accurately than
 * slices of a circle. One hue is enough because the bars are the same kind of
 * thing; colour does not need to tell them apart, the labels do.
 *
 * Every figure is also printed as text, so nothing depends on hovering or on
 * seeing colour. The tooltip adds the yearly cost.
 */
export function CategoryBars({
  categories,
  totalMonthly,
  currency,
}: {
  categories: CategoryTotal[];
  totalMonthly: number;
  currency: string;
}) {
  const largest = Math.max(...categories.map((c) => c.monthly), 1);

  return (
    <ul className="flex flex-col gap-3" aria-label="Monthly cost by category">
      {categories.map(({ category, monthly, count }) => {
        const { label, icon: Icon } = CATEGORY_META[category];
        const share =
          totalMonthly > 0 ? Math.round((monthly / totalMonthly) * 100) : 0;
        const width = Math.max((monthly / largest) * 100, 1.5);
        const detail = `${count} ${count === 1 ? "subscription" : "subscriptions"} · ${share}%`;

        return (
          <li key={category}>
            <Tooltip>
              <TooltipTrigger asChild>
                {/* The whole row is the hover and focus target, not the thin bar. */}
                <div
                  tabIndex={0}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-md p-1 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[11rem_1fr_auto]"
                  aria-label={`${label}: ${formatMoney(monthly, currency)} a month, ${detail}`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Icon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{label}</p>
                      <p className="text-xs text-muted-foreground">{detail}</p>
                    </div>
                  </div>
                  {/* Bar: grows from a square baseline, 4px rounded data end. */}
                  <div className="order-last col-span-2 h-3 sm:order-none sm:col-span-1">
                    <div
                      className="h-3 rounded-r-[4px] bg-chart-1"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium tabular-nums">
                    {formatMoney(monthly, currency)}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p className="font-semibold tabular-nums">
                  {formatMoney(monthly, currency)} a month ·{" "}
                  {formatMoney(monthly * 12, currency)} a year
                </p>
                <p>
                  {label}, {detail}
                </p>
              </TooltipContent>
            </Tooltip>
          </li>
        );
      })}
    </ul>
  );
}
