import { describe, expect, it } from "vitest";

import { dueReminderOffset, inDays } from "./reminders";

const offsets = [90, 30, 7];
const due = (daysLeft: number, alreadySent: number[] = []) =>
  dueReminderOffset({ daysLeft, offsets, alreadySent });

describe("dueReminderOffset", () => {
  it("sends nothing before the first reminder date", () => {
    expect(due(120)).toBeNull();
    expect(due(91)).toBeNull();
  });

  it("sends each reminder on its day", () => {
    expect(due(90)).toBe(90);
    expect(due(30, [90])).toBe(30);
    expect(due(7, [90, 30])).toBe(7);
  });

  it("sends nothing again once that reminder went out", () => {
    expect(due(89, [90])).toBeNull();
    expect(due(29, [90, 30])).toBeNull();
    expect(due(3, [90, 30, 7])).toBeNull();
  });

  it("sends only ONE reminder for an item added late", () => {
    // Added 5 days before expiry: one "7 day" email, not three.
    expect(due(5)).toBe(7);
    expect(due(4, [7])).toBeNull();
  });

  it("catches up after a missed day", () => {
    // The job did not run on day 30; on day 28 the 30 day reminder still goes.
    expect(due(28, [90])).toBe(30);
  });

  it("never sends an older, larger reminder late", () => {
    // 30 day reminder was missed entirely, but the 7 day one already went.
    expect(due(6, [90, 7])).toBeNull();
  });

  it("supports a reminder on the day itself (offset 0)", () => {
    expect(
      dueReminderOffset({ daysLeft: 0, offsets: [7, 0], alreadySent: [7] }),
    ).toBe(0);
  });

  it("ignores expired items", () => {
    expect(due(-1)).toBeNull();
  });
});

describe("inDays", () => {
  it("reads naturally", () => {
    expect(inDays(0)).toBe("today");
    expect(inDays(1)).toBe("tomorrow");
    expect(inDays(30)).toBe("in 30 days");
  });
});
