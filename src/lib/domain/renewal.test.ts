import { describe, expect, it } from "vitest";

import { addMonths, nextRenewal } from "./renewal";

describe("addMonths", () => {
  it("clamps to the end of shorter months", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29"); // leap year
    expect(addMonths("2027-01-31", 3)).toBe("2027-04-30");
  });

  it("returns to the original day when the month is long enough", () => {
    // Counted from the anchor, so it does not stay stuck on the 28th.
    expect(addMonths("2027-01-31", 2)).toBe("2027-03-31");
  });

  it("crosses year boundaries in both directions", () => {
    expect(addMonths("2026-11-15", 3)).toBe("2027-02-15");
    expect(addMonths("2027-01-15", -2)).toBe("2026-11-15");
  });
});

describe("nextRenewal", () => {
  const today = "2026-12-13";

  it("keeps a renewal date that is today or later", () => {
    expect(nextRenewal("2026-12-13", "monthly", today)).toBe("2026-12-13");
    expect(nextRenewal("2027-01-05", "monthly", today)).toBe("2027-01-05");
  });

  it("rolls a past date forward by whole billing cycles", () => {
    expect(nextRenewal("2026-11-05", "monthly", today)).toBe("2027-01-05");
    expect(nextRenewal("2026-12-01", "weekly", today)).toBe("2026-12-15");
    expect(nextRenewal("2026-03-20", "quarterly", today)).toBe("2026-12-20");
    expect(nextRenewal("2024-02-29", "yearly", today)).toBe("2027-02-28");
  });

  it("keeps the 31st across short months", () => {
    expect(nextRenewal("2026-10-31", "monthly", "2027-03-01")).toBe(
      "2027-03-31",
    );
  });

  it("handles dates stored long ago", () => {
    expect(nextRenewal("2006-12-14", "weekly", today)).toBe("2026-12-17");
  });
});
