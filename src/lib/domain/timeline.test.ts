import { describe, expect, it } from "vitest";

import { buildTimeline, groupByMonth } from "./timeline";

const today = "2026-12-14";
const doc = (id: string, expiry_date: string | null) => ({
  id,
  title: `Doc ${id}`,
  expiry_date,
  person: null,
});
const sub = (
  id: string,
  next_renewal_date: string,
  billing_cycle: "weekly" | "monthly" | "yearly" = "monthly",
  is_active = true,
) => ({
  id,
  name: `Sub ${id}`,
  next_renewal_date,
  billing_cycle,
  is_active,
  person: null,
});

describe("buildTimeline", () => {
  it("includes documents expiring within 90 days, but not expired or later ones", () => {
    const events = buildTimeline({
      documents: [
        doc("today", "2026-12-14"),
        doc("day90", "2027-03-14"),
        doc("day91", "2027-03-15"),
        doc("expired", "2026-12-13"),
        doc("never", null),
      ],
      subscriptions: [],
      today,
    });
    expect(events.map((e) => e.title)).toEqual(["Doc today", "Doc day90"]);
    expect(events[0]?.daysLeft).toBe(0);
  });

  it("shows only the next payment of each active subscription", () => {
    const events = buildTimeline({
      documents: [],
      subscriptions: [
        sub("weekly", "2026-12-20", "weekly"),
        sub("paused", "2026-12-20", "monthly", false),
        sub("yearly", "2027-06-01", "yearly"),
      ],
      today,
    });
    expect(events.map((e) => e.title)).toEqual(["Sub weekly"]);
  });

  it("rolls a past payment date forward before placing it", () => {
    const [event] = buildTimeline({
      documents: [],
      subscriptions: [sub("overdue", "2026-11-30")],
      today,
    });
    expect(event?.date).toBe("2026-12-30");
  });

  it("sorts by date, then documents before subscriptions on the same day", () => {
    const events = buildTimeline({
      documents: [doc("b", "2027-01-05"), doc("a", "2026-12-20")],
      subscriptions: [sub("x", "2027-01-05")],
      today,
    });
    expect(events.map((e) => e.title)).toEqual(["Doc a", "Doc b", "Sub x"]);
  });
});

describe("groupByMonth", () => {
  it("groups events by calendar month in order", () => {
    const events = buildTimeline({
      documents: [
        doc("dec", "2026-12-20"),
        doc("jan1", "2027-01-02"),
        doc("jan2", "2027-01-30"),
      ],
      subscriptions: [],
      today,
    });
    expect(
      groupByMonth(events).map(([month, list]) => [month, list.length]),
    ).toEqual([
      ["2026-12", 1],
      ["2027-01", 2],
    ]);
  });
});
