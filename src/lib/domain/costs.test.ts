import { describe, expect, it } from "vitest";

import { monthlyCost, totalsByCurrency, yearlyCost } from "./costs";

describe("monthlyCost and yearlyCost", () => {
  it("normalises every billing cycle", () => {
    expect(monthlyCost(1099, "monthly")).toBe(1099);
    expect(yearlyCost(1099, "monthly")).toBe(13188);
    expect(yearlyCost(1000, "weekly")).toBe(52000);
    expect(monthlyCost(1000, "weekly")).toBeCloseTo(4333.33, 2);
    expect(monthlyCost(3000, "quarterly")).toBe(1000);
    expect(monthlyCost(9500, "yearly")).toBeCloseTo(791.67, 2);
  });
});

const sub = (
  amount_minor: number,
  billing_cycle: "weekly" | "monthly" | "quarterly" | "yearly",
  category: "streaming" | "software" | "fitness",
  currency = "GBP",
  is_active = true,
) => ({ amount_minor, billing_cycle, category, currency, is_active });

describe("totalsByCurrency", () => {
  it("adds up monthly and yearly totals and splits them by category", () => {
    const [gbp] = totalsByCurrency([
      sub(1099, "monthly", "streaming"),
      sub(599, "monthly", "streaming"),
      sub(9500, "yearly", "software"),
      sub(3500, "monthly", "fitness"),
    ]);
    expect(gbp?.count).toBe(4);
    expect(gbp?.yearly).toBe((1099 + 599 + 3500) * 12 + 9500);
    expect(gbp?.monthly).toBeCloseTo(1099 + 599 + 3500 + 9500 / 12, 6);
    // Largest category first.
    expect(gbp?.byCategory.map((c) => c.category)).toEqual([
      "fitness",
      "streaming",
      "software",
    ]);
    expect(gbp?.byCategory[1]).toMatchObject({ monthly: 1698, count: 2 });
  });

  it("never mixes currencies", () => {
    const totals = totalsByCurrency([
      sub(1000, "monthly", "streaming", "GBP"),
      sub(1000, "monthly", "streaming", "EUR"),
      sub(500, "monthly", "software", "GBP"),
    ]);
    expect(totals.map((t) => [t.currency, t.monthly])).toEqual([
      ["GBP", 1500],
      ["EUR", 1000],
    ]);
  });

  it("leaves out paused or cancelled subscriptions", () => {
    const totals = totalsByCurrency([
      sub(1000, "monthly", "streaming"),
      sub(9999, "monthly", "software", "GBP", false),
    ]);
    expect(totals[0]?.monthly).toBe(1000);
    expect(totals[0]?.count).toBe(1);
  });

  it("returns nothing for no subscriptions", () => {
    expect(totalsByCurrency([])).toEqual([]);
  });
});
