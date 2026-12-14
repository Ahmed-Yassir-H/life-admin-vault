import { describe, expect, it } from "vitest";

import { filterSubscriptions, parseSubscriptionFilters } from "./filters";

const sam = { id: "6d3c1c1a-1b1a-4b6e-9a51-2c7f1d9e0a01", display_name: "Sam" };

const subs = [
  {
    name: "Netflix",
    category: "streaming",
    payment_method_label: "Visa ending 1234",
    is_active: true,
    person: null,
  },
  {
    name: "Disney+",
    category: "streaming",
    payment_method_label: null,
    is_active: false,
    person: null,
  },
  {
    name: "Gym",
    category: "fitness",
    payment_method_label: "Direct debit",
    is_active: true,
    person: sam,
  },
  {
    name: "Spotify",
    category: "music",
    payment_method_label: "PayPal",
    is_active: true,
    person: sam,
  },
] as const;
const all = [...subs];
const names = (list: readonly { name: string }[]) => list.map((s) => s.name);

describe("filterSubscriptions", () => {
  it("searches name, category, payment label and person", () => {
    expect(names(filterSubscriptions(all, { q: "streaming" }))).toEqual([
      "Netflix",
      "Disney+",
    ]);
    expect(names(filterSubscriptions(all, { q: "paypal" }))).toEqual([
      "Spotify",
    ]);
    expect(names(filterSubscriptions(all, { q: "sam gym" }))).toEqual(["Gym"]);
  });

  it("filters by status, category and person", () => {
    expect(names(filterSubscriptions(all, { status: "paused" }))).toEqual([
      "Disney+",
    ]);
    expect(filterSubscriptions(all, { status: "active" })).toHaveLength(3);
    expect(names(filterSubscriptions(all, { category: "fitness" }))).toEqual([
      "Gym",
    ]);
    expect(
      names(filterSubscriptions(all, { person: sam.id, category: "music" })),
    ).toEqual(["Spotify"]);
  });
});

describe("parseSubscriptionFilters", () => {
  it("ignores tampered URL values", () => {
    expect(
      parseSubscriptionFilters({
        category: "crypto",
        status: "deleted",
        q: " gym ",
      }),
    ).toEqual({ q: "gym" });
  });
});
