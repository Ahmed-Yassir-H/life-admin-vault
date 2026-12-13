import { describe, expect, it } from "vitest";

import {
  addDays,
  daysBetween,
  formatDate,
  isIsoDate,
  todayInTimeZone,
} from "./dates";

describe("isIsoDate", () => {
  it("accepts real calendar dates", () => {
    expect(isIsoDate("2031-03-12")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true); // leap year
  });

  it.each([
    "2027-02-29",
    "2026-13-01",
    "2026-04-31",
    "12/03/2031",
    "2031-3-12",
    "",
  ])("rejects %s", (value) => {
    expect(isIsoDate(value)).toBe(false);
  });
});

describe("daysBetween", () => {
  it("counts whole days, including negative spans", () => {
    expect(daysBetween("2026-12-13", "2026-12-13")).toBe(0);
    expect(daysBetween("2026-12-13", "2027-01-12")).toBe(30);
    expect(daysBetween("2026-12-13", "2026-12-10")).toBe(-3);
  });

  it("is not thrown off by daylight saving changes", () => {
    // UK clocks go forward on 29 March 2026.
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
  });

  it("handles leap years", () => {
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
  });
});

describe("addDays", () => {
  it("moves across month and year boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
});

describe("todayInTimeZone", () => {
  // 23:30 UTC on 13 Dec is already 14 Dec in Dubai (UTC+4)
  // and still 13 Dec in New York (UTC-5).
  const lateEvening = new Date("2026-12-13T23:30:00Z");

  it("uses the user's own time zone", () => {
    expect(todayInTimeZone("Europe/London", lateEvening)).toBe("2026-12-13");
    expect(todayInTimeZone("Asia/Dubai", lateEvening)).toBe("2026-12-14");
    expect(todayInTimeZone("America/New_York", lateEvening)).toBe("2026-12-13");
  });
});

describe("formatDate", () => {
  it("prints a fixed, readable format", () => {
    expect(formatDate("2031-03-12")).toBe("12 Mar 2031");
  });
});
