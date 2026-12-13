import { describe, expect, it } from "vitest";

import { extractExpiryCandidates, mrzCheckDigit } from "./extract-dates";

const today = "2026-12-13";
const best = (text: string, on = today) =>
  extractExpiryCandidates(text, on)[0]?.date ?? null;

describe("mrzCheckDigit", () => {
  // Values from the ICAO 9303 specimen passport.
  it("matches the ICAO specimen check digits", () => {
    expect(mrzCheckDigit("740812")).toBe(2);
    expect(mrzCheckDigit("120415")).toBe(9);
    expect(mrzCheckDigit("L898902C3")).toBe(6);
  });
});

describe("extractExpiryCandidates: machine readable zone", () => {
  it("reads the expiry date from a passport MRZ (TD3)", () => {
    const text = [
      "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<",
      "L898902C36UTO7408122F1204159ZE184226B<<<<<10",
    ].join("\n");
    const [first] = extractExpiryCandidates(text, "2011-06-01");
    expect(first).toMatchObject({ date: "2012-04-15", source: "mrz" });
  });

  it("reads the expiry date from an ID card MRZ (TD1), even with OCR spaces", () => {
    const text = [
      "I<UTOD231458907<<<<<<<<<<<<<<<",
      "7408122 F1204159UTO<<<<<<<<<<<6",
      "ERIKSSON<<ANNA<MARIA<<<<<<<<<<",
    ].join("\n");
    expect(best(text, "2011-06-01")).toBe("2012-04-15");
  });

  it("copes with real Tesseract output: blank lines and misread '<' characters", () => {
    // Captured from Tesseract.js scanning a specimen passport in this app.
    const ocr =
      "SPECIMEN PASSPORT\n\nSurname: SPECIMEN\n\nDate of birth\n\n04 JUN 1988\n\n" +
      "Date of issue\n\n12 MAR 2021\n\nDate of expiry\n\n12 MAR 2031\n" +
      "P<GBRSPECIMEN<KKTEST<K<K<LLLLL LLL LLL LLL LLL Lk\n" +
      "AB12345671GBR8806046F3103120<<KLLLLL04\n";
    const [first, second] = extractExpiryCandidates(ocr, today);
    expect(first).toMatchObject({ date: "2031-03-12", source: "mrz" });
    // The issue date is not labelled as an expiry, so it ranks lower.
    expect(second?.date).toBe("2021-03-12");
  });

  it("ignores an MRZ line whose check digit does not match (a misread)", () => {
    const text = "L898902C36UTO7408122F1204158ZE184226B<<<<<10";
    expect(
      extractExpiryCandidates(text, "2011-06-01").some(
        (c) => c.source === "mrz",
      ),
    ).toBe(false);
  });
});

describe("extractExpiryCandidates: visible text", () => {
  it("picks the labelled expiry date over birth and issue dates", () => {
    const text = `
      Surname SMITH
      Date of birth / Date de naissance
      04 JUN /JUIN 88
      Date of issue / Date de délivrance
      12 MAR /MARS 21
      Date of expiry / Date d'expiration
      12 MAR /MARS 31
    `;
    expect(best(text)).toBe("2031-03-12");
  });

  it("understands UK driving licence fields 4a (issue) and 4b (expiry)", () => {
    const text =
      "3. 04.06.1988 UNITED KINGDOM\n4a. 12.03.2020 4c. DVLA\n4b. 11.03.2030";
    expect(best(text)).toBe("2030-03-11");
  });

  it("reads 'valid until' on an insurance letter", () => {
    expect(best("Your policy is valid until 31/12/2027. Thank you.")).toBe(
      "2027-12-31",
    );
  });

  it("swaps US style dates when the month cannot be a month", () => {
    expect(best("EXPIRES 03/15/2028")).toBe("2028-03-15");
  });

  it("reads ISO dates and written month names", () => {
    expect(best("Renewal date: 2027-08-01")).toBe("2027-08-01");
    expect(best("Valid through March 5, 2029")).toBe("2029-03-05");
  });

  it("prefers a future date when nothing is labelled", () => {
    expect(best("Printed 01/02/2024\nRef 14/09/2028")).toBe("2028-09-14");
  });

  it("ignores impossible and implausible dates", () => {
    expect(best("Expiry 31/02/2030")).toBeNull();
    expect(best("Expiry 01/01/2190")).toBeNull();
  });

  it("returns nothing when there are no dates", () => {
    expect(
      extractExpiryCandidates("Hello world, no dates here", today),
    ).toEqual([]);
  });

  it("returns at most 3 suggestions, without duplicates", () => {
    const text =
      "EXPIRY 01/01/2030\nEXPIRY 01.01.2030\n02/02/2031\n03/03/2032\n04/04/2033";
    const result = extractExpiryCandidates(text, today);
    expect(result).toHaveLength(3);
    expect(new Set(result.map((c) => c.date)).size).toBe(3);
  });

  it("stays fast on huge or hostile input", () => {
    const hostile = `${"1/".repeat(50_000)}\n${"A".repeat(200_000)}`;
    const start = performance.now();
    extractExpiryCandidates(hostile, today);
    expect(performance.now() - start).toBeLessThan(200);
  });
});
