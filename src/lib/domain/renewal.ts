import type { BillingCycle } from "@/types/db";

import { addDays, type IsoDate } from "./dates";

const MONTHS_PER_CYCLE: Partial<Record<BillingCycle, number>> = {
  monthly: 1,
  quarterly: 3,
  yearly: 12,
};

/**
 * `anchor` moved forward by `months`, keeping the anchor's day of the month
 * where possible: 31 Jan + 1 month = 28 Feb (or 29 in a leap year), and
 * 31 Jan + 2 months = 31 Mar. Always counted from the ANCHOR, never from the
 * previous result, so a renewal on the 31st does not drift to the 28th forever.
 */
export function addMonths(anchor: IsoDate, months: number): IsoDate {
  const [y, m, d] = anchor.split("-").map(Number) as [number, number, number];
  const totalMonths = y * 12 + (m - 1) + months;
  const year = Math.floor(totalMonths / 12);
  const month = (totalMonths % 12) + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(d, lastDay);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The date of the n-th renewal after `anchor`. */
export function renewalAfter(
  anchor: IsoDate,
  cycle: BillingCycle,
  n: number,
): IsoDate {
  if (cycle === "weekly") return addDays(anchor, 7 * n);
  return addMonths(anchor, MONTHS_PER_CYCLE[cycle]! * n);
}

/**
 * The next renewal on or after `today`. The stored date can be in the past
 * (the daily job that moves it forward may not have run yet), so the UI
 * always shows this calculated date instead of trusting the stored one.
 */
export function nextRenewal(
  stored: IsoDate,
  cycle: BillingCycle,
  today: IsoDate,
): IsoDate {
  if (stored >= today) return stored;
  // Bounded loop: even a weekly renewal stored 20 years ago is ~1000 steps.
  for (let n = 1; n <= 5000; n++) {
    const next = renewalAfter(stored, cycle, n);
    if (next >= today) return next;
  }
  return today;
}
