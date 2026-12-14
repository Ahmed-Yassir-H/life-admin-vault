import type { BillingCycle, SubscriptionCategory } from "@/types/db";

/**
 * Normalises subscriptions to monthly and yearly costs so different billing
 * cycles can be added up. A year is 52 weeks, 12 months or 4 quarters, so a
 * weekly £10 costs £520 a year and about £43.33 a month.
 *
 * Totals are kept as exact (possibly fractional) minor units and rounded only
 * when displayed, so rounding errors never add up across many items.
 */
export const CYCLES_PER_YEAR: Record<BillingCycle, number> = {
  weekly: 52,
  monthly: 12,
  quarterly: 4,
  yearly: 1,
};

export function yearlyCost(amountMinor: number, cycle: BillingCycle): number {
  return amountMinor * CYCLES_PER_YEAR[cycle];
}

export function monthlyCost(amountMinor: number, cycle: BillingCycle): number {
  return yearlyCost(amountMinor, cycle) / 12;
}

type Costable = {
  amount_minor: number;
  currency: string;
  billing_cycle: BillingCycle;
  category: SubscriptionCategory;
  is_active: boolean;
};

export type CategoryTotal = {
  category: SubscriptionCategory;
  monthly: number;
  count: number;
};

export type CurrencyTotal = {
  currency: string;
  monthly: number;
  yearly: number;
  count: number;
  /** Largest first. */
  byCategory: CategoryTotal[];
};

/**
 * Totals per currency, active subscriptions only. Currencies are never mixed
 * or converted (that would need live exchange rates from a paid or external
 * API): £10 and €10 are reported separately.
 * Currencies are ordered by number of subscriptions, then by code.
 */
export function totalsByCurrency(items: Costable[]): CurrencyTotal[] {
  const totals = new Map<string, CurrencyTotal>();

  for (const item of items) {
    if (!item.is_active) continue;
    const total = totals.get(item.currency) ?? {
      currency: item.currency,
      monthly: 0,
      yearly: 0,
      count: 0,
      byCategory: [],
    };
    const monthly = monthlyCost(item.amount_minor, item.billing_cycle);
    total.monthly += monthly;
    total.yearly += yearlyCost(item.amount_minor, item.billing_cycle);
    total.count += 1;

    const category = total.byCategory.find((c) => c.category === item.category);
    if (category) {
      category.monthly += monthly;
      category.count += 1;
    } else {
      total.byCategory.push({ category: item.category, monthly, count: 1 });
    }
    totals.set(item.currency, total);
  }

  return [...totals.values()]
    .map((total) => ({
      ...total,
      byCategory: total.byCategory.sort((a, b) => b.monthly - a.monthly),
    }))
    .sort((a, b) => b.count - a.count || a.currency.localeCompare(b.currency));
}
