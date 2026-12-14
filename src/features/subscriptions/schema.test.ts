import { describe, expect, it } from "vitest";

import { looksLikeCardNumber, subscriptionSchema } from "./schema";

const valid = {
  name: " Netflix ",
  amount: "10.99",
  currency: "gbp",
  billingCycle: "monthly",
  nextRenewalDate: "2027-01-05",
  category: "streaming",
  personId: "",
  paymentMethodLabel: "Visa ending 1234",
  isActive: true,
  remindersEnabled: true,
  notes: "",
} as const;

describe("subscriptionSchema", () => {
  it("cleans the input", () => {
    expect(subscriptionSchema.parse(valid)).toEqual({
      ...valid,
      name: "Netflix",
      currency: "GBP",
      personId: null,
      notes: null,
    });
  });

  it("accepts its own output, because the server re-validates it", () => {
    const once = subscriptionSchema.parse(valid);
    expect(subscriptionSchema.parse(once)).toEqual(once);
  });

  it("checks the amount against the currency's decimals", () => {
    expect(
      subscriptionSchema.safeParse({ ...valid, amount: "9.999" }).success,
    ).toBe(false);
    expect(
      subscriptionSchema.safeParse({
        ...valid,
        amount: "1200",
        currency: "JPY",
      }).success,
    ).toBe(true);
    expect(
      subscriptionSchema.safeParse({
        ...valid,
        amount: "12.50",
        currency: "JPY",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown currencies and impossible dates", () => {
    expect(
      subscriptionSchema.safeParse({ ...valid, currency: "XYZ" }).success,
    ).toBe(false);
    expect(
      subscriptionSchema.safeParse({ ...valid, nextRenewalDate: "2027-02-30" })
        .success,
    ).toBe(false);
  });

  it("refuses anything that looks like a card number", () => {
    const result = subscriptionSchema.safeParse({
      ...valid,
      paymentMethodLabel: "4111 1111 1111 1111",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["paymentMethodLabel"]);
  });
});

describe("looksLikeCardNumber", () => {
  it("allows normal labels", () => {
    expect(looksLikeCardNumber("Visa ending 1234")).toBe(false);
    expect(looksLikeCardNumber("PayPal")).toBe(false);
    expect(looksLikeCardNumber("Direct debit")).toBe(false);
  });

  it("catches long digit runs, even split by spaces or dashes", () => {
    expect(looksLikeCardNumber("4111-1111-1111-1111")).toBe(true);
    expect(looksLikeCardNumber("acct 12345678")).toBe(true);
  });
});
