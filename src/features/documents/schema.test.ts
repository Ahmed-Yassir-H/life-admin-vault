import { describe, expect, it } from "vitest";

import { documentSchema, lastFour } from "./schema";

describe("lastFour", () => {
  it("keeps only the last 4 letters or digits", () => {
    expect(lastFour("123 456 789")).toBe("6789");
    expect(lastFour("ab-12-cd")).toBe("12CD");
    expect(lastFour("42")).toBe("42");
  });

  it("returns null when there is nothing to keep", () => {
    expect(lastFour("")).toBeNull();
    expect(lastFour(" - ")).toBeNull();
  });

  it("is idempotent, so the server can safely run it again", () => {
    expect(lastFour(lastFour("123456789")!)).toBe("6789");
  });
});

const valid = {
  personId: "0b5c4c43-8a8f-4d43-9a1e-2f6f8f0c9d11",
  type: "passport",
  title: "  Sam's passport ",
  documentNumber: "123456789",
  issuingCountry: "gb",
  issueDate: "2021-03-12",
  expiryDate: "2031-03-12",
  notes: "",
  remindersEnabled: true,
} as const;

describe("documentSchema", () => {
  it("cleans the input for the database", () => {
    expect(documentSchema.parse(valid)).toEqual({
      personId: valid.personId,
      type: "passport",
      title: "Sam's passport",
      documentNumber: "6789",
      issuingCountry: "GB",
      issueDate: "2021-03-12",
      expiryDate: "2031-03-12",
      notes: null,
      remindersEnabled: true,
    });
  });

  it("accepts its own output, because the server re-validates what the browser already cleaned", () => {
    const once = documentSchema.parse({
      ...valid,
      issuingCountry: "",
      notes: "",
    });
    expect(documentSchema.parse(once)).toEqual(once);
  });

  it("allows documents without dates (e.g. birth certificates)", () => {
    const result = documentSchema.parse({
      ...valid,
      issueDate: "",
      expiryDate: "",
    });
    expect(result.expiryDate).toBeNull();
  });

  it("rejects an expiry date before the issue date", () => {
    const result = documentSchema.safeParse({
      ...valid,
      expiryDate: "2020-01-01",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["expiryDate"]);
  });

  it("rejects unknown countries and impossible dates", () => {
    expect(
      documentSchema.safeParse({ ...valid, issuingCountry: "XX" }).success,
    ).toBe(false);
    expect(
      documentSchema.safeParse({ ...valid, expiryDate: "2031-02-30" }).success,
    ).toBe(false);
  });
});
