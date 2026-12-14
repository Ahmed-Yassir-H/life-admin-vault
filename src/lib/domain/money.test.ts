import { describe, expect, it } from "vitest";

import {
  currencyDigits,
  formatMoney,
  fromMinorUnits,
  isCurrencyCode,
  toMinorUnits,
} from "./money";

describe("currencyDigits", () => {
  it("knows that not every currency has 2 decimals", () => {
    expect(currencyDigits("GBP")).toBe(2);
    expect(currencyDigits("JPY")).toBe(0);
    expect(currencyDigits("KWD")).toBe(3);
  });
});

describe("toMinorUnits", () => {
  it("converts typed amounts without floating point errors", () => {
    expect(toMinorUnits("12.99", "GBP")).toBe(1299);
    expect(toMinorUnits("0.29", "GBP")).toBe(29); // 0.29 * 100 = 28.999... in floats
    expect(toMinorUnits("10", "EUR")).toBe(1000);
    expect(toMinorUnits("9.5", "USD")).toBe(950);
    expect(toMinorUnits("1,200", "JPY")).toBe(1200);
    expect(toMinorUnits("1.250", "KWD")).toBe(1250);
  });

  it("rejects invalid amounts", () => {
    expect(toMinorUnits("12.999", "GBP")).toBeNull();
    expect(toMinorUnits("12.5", "JPY")).toBeNull();
    expect(toMinorUnits("-3", "GBP")).toBeNull();
    expect(toMinorUnits("abc", "GBP")).toBeNull();
    expect(toMinorUnits("", "GBP")).toBeNull();
  });
});

describe("fromMinorUnits and formatMoney", () => {
  it("round-trips amounts for the edit form", () => {
    expect(fromMinorUnits(1299, "GBP")).toBe("12.99");
    expect(fromMinorUnits(5, "GBP")).toBe("0.05");
    expect(fromMinorUnits(1200, "JPY")).toBe("1200");
  });

  it("formats with the right symbol and decimals", () => {
    expect(formatMoney(1299, "GBP")).toBe("£12.99");
    expect(formatMoney(1200, "JPY")).toBe("JP¥1,200");
    expect(formatMoney(4333.33, "GBP")).toBe("£43.33");
  });
});

describe("isCurrencyCode", () => {
  it("accepts real ISO currency codes only", () => {
    expect(isCurrencyCode("GBP")).toBe(true);
    expect(isCurrencyCode("SDG")).toBe(true);
    expect(isCurrencyCode("XYZ")).toBe(false);
    expect(isCurrencyCode("gbp")).toBe(false);
  });
});
