import { describe, expect, it } from "vitest";

import { describeExpiry, EXPIRING_SOON_DAYS, getExpiryStatus } from "./status";

const today = "2026-12-13";

describe("getExpiryStatus", () => {
  it("returns no_expiry when there is no date", () => {
    expect(getExpiryStatus(null, today)).toEqual({
      status: "no_expiry",
      daysLeft: null,
    });
  });

  it("is still valid on the expiry date itself (expiring soon, 0 days)", () => {
    expect(getExpiryStatus("2026-12-13", today)).toEqual({
      status: "expiring_soon",
      daysLeft: 0,
    });
  });

  it("is expired the day after the expiry date", () => {
    expect(getExpiryStatus("2026-12-12", today)).toEqual({
      status: "expired",
      daysLeft: -1,
    });
  });

  it(`is expiring soon at exactly ${EXPIRING_SOON_DAYS} days`, () => {
    expect(getExpiryStatus("2027-01-12", today).status).toBe("expiring_soon");
  });

  it(`is valid at ${EXPIRING_SOON_DAYS + 1} days`, () => {
    expect(getExpiryStatus("2027-01-13", today).status).toBe("valid");
  });

  it("supports a custom 'soon' window", () => {
    expect(getExpiryStatus("2027-03-01", today, 90).status).toBe(
      "expiring_soon",
    );
  });
});

describe("describeExpiry", () => {
  it.each([
    [null, "No expiry date"],
    [0, "Expires today"],
    [1, "Expires tomorrow"],
    [-1, "Expired yesterday"],
    [12, "Expires in 12 days"],
    [-40, "Expired 40 days ago"],
    [120, "Expires in 4 months"],
    [1500, "Expires in 4 years"],
  ])("daysLeft %s → %s", (daysLeft, text) => {
    expect(describeExpiry(daysLeft)).toBe(text);
  });
});
