import { describe, expect, it } from "vitest";

import { parseMrz } from "./mrz";
import { parseDocumentText, suggestTitle } from "./parse-document";
import { toLines } from "./text";

const today = "2026-12-13";

// A specimen GBR passport MRZ with correct check digits
// (number AB1234567, born 4 Jun 1988, expires 12 Mar 2031).
const PASSPORT_MRZ = [
  "P<GBRSPECIMEN<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<<",
  "AB12345671GBR8806046F3103120<<<<<<<<<<<<<<04",
].join("\n");

describe("parseMrz", () => {
  it("reads every field of the ICAO specimen passport", () => {
    const [result] = parseMrz(
      toLines(
        "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F1204159ZE184226B<<<<<10",
      ),
    );
    expect(result).toMatchObject({
      expiry: "2012-04-15",
      documentCode: "P",
      country: "UTO",
      documentNumber: "L898902C3",
      surname: "ERIKSSON",
      givenNames: ["ANNA", "MARIA"],
    });
  });

  it("reads the ICAO specimen ID card (three lines)", () => {
    const [result] = parseMrz(
      toLines(
        "I<UTOD231458907<<<<<<<<<<<<<<<\n7408122F1204159UTO<<<<<<<<<<<6\nERIKSSON<<ANNA<MARIA<<<<<<<<<<",
      ),
    );
    expect(result).toMatchObject({
      documentCode: "I",
      country: "UTO",
      documentNumber: "D23145890",
      surname: "ERIKSSON",
      givenNames: ["ANNA", "MARIA"],
    });
  });

  it("drops a document number whose check digit is wrong", () => {
    const [result] = parseMrz(
      toLines(
        "P<GBRSPECIMEN<<ANNA<<<<<<<<<<<<<<<<<<<<<<<<<<\nAB12345679GBR8806046F3103120<<<<<<<<<<<<<<04",
      ),
    );
    expect(result?.expiry).toBe("2031-03-12");
    expect(result?.documentNumber).toBeNull();
  });

  it("gives no name when OCR garbled the '<' fillers, rather than a wrong one", () => {
    const [result] = parseMrz(
      toLines(
        "P<GBRSPECIMEN<KKTEST<K<K<LLLLL LLL LLL\nAB12345671GBR8806046F3103120<<KLLLLL04",
      ),
    );
    expect(result?.expiry).toBe("2031-03-12");
    expect(result?.givenNames).toEqual([]);
    expect(result?.surname).toBeNull();
  });
});

describe("parseDocumentText", () => {
  it("fills in a passport from its machine readable zone", () => {
    const details = parseDocumentText(
      `PASSPORT\nDate of issue\n12 MAR 2021\nDate of expiry\n12 MAR 2031\n${PASSPORT_MRZ}`,
      today,
    );
    expect(details).toMatchObject({
      type: "passport",
      holderName: { given: "Anna Maria", surname: "Specimen" },
      documentNumberLast4: "4567",
      issuingCountry: "GB",
      issueDate: "2021-03-12",
      suggestedTitle: "Anna's passport",
      fromMrz: true,
    });
    // The issue date is not offered as an expiry choice.
    expect(details.expiryCandidates.map((c) => c.date)).toEqual(["2031-03-12"]);
  });

  it("never returns the full document number", () => {
    const details = parseDocumentText(PASSPORT_MRZ, today);
    expect(JSON.stringify(details)).not.toContain("AB1234567");
  });

  it("reads a UK driving licence from its printed labels", () => {
    const details = parseDocumentText(
      [
        "DRIVING LICENCE",
        "1. MORGAN",
        "2. SARAH MEREDITH",
        "4a. 19.01.2018 4c. DVLA",
        "4b. 18.01.2028",
        "5. MORGA753116SM9IJ",
      ].join("\n"),
      today,
    );
    expect(details).toMatchObject({
      type: "driving_licence",
      issueDate: "2018-01-19",
      issuingCountry: null,
      suggestedTitle: "Driving licence",
    });
    expect(details.expiryCandidates[0]?.date).toBe("2028-01-18");
  });

  it("reads names and numbers from bilingual labels", () => {
    const details = parseDocumentText(
      [
        "IDENTITY CARD / CARTE D'IDENTITE",
        "Surname / Nom",
        "ABDELRAHIM",
        "Given names / Prenoms",
        "AHMED",
        "Card No. 7841 2290 551",
        "Date of expiry 06/06/2032",
      ].join("\n"),
      today,
    );
    expect(details).toMatchObject({
      type: "national_id",
      holderName: { given: "Ahmed", surname: "Abdelrahim" },
      suggestedTitle: "Ahmed's ID card",
    });
    expect(details.expiryCandidates[0]?.date).toBe("2032-06-06");
  });

  it("reads a bilingual passport where Arabic text turns into stray letters", () => {
    // Shaped like real Tesseract output for an Arabic/English data page with
    // no readable machine code: labels in columns, values on the next line,
    // and the Arabic read as short mixed-case junk.
    const ocr = [
      "Jgall dag gu",
      "REPUBLIC OF THE SUDAN",
      "PASSPORT eal yl>",
      "Type Code of State Passport No. ly",
      "P SDN P01234567",
      "Name eull",
      "AHMED ABDELRAHIM MOHAMED pal",
      "Nationality avid",
      "SUDANESE",
      "Date of Birth eh tu",
      "01 JAN 1995",
      "Date of Issue Date of Expiry yall",
      "07 JUN 2022 06 JUN 2032",
    ].join("\n");
    const details = parseDocumentText(ocr, today);
    expect(details).toMatchObject({
      type: "passport",
      holderName: { given: "Ahmed", surname: "Abdelrahim Mohamed" },
      documentNumberLast4: "4567",
      issuingCountry: "SD",
      issueDate: "2022-06-07",
      suggestedTitle: "Ahmed's passport",
      fromMrz: false,
    });
    expect(details.expiryCandidates.map((c) => c.date)).toEqual(["2032-06-06"]);
  });

  it("finds the country from a 'Republic of ...' header", () => {
    expect(
      parseDocumentText("REPUBLIC OF THE SUDAN\nIDENTITY CARD", today)
        .issuingCountry,
    ).toBe("SD");
    // "South Sudan" wins over "Sudan" because it is the longer, exact name.
    expect(
      parseDocumentText("REPUBLIC OF SOUTH SUDAN\nPASSPORT", today)
        .issuingCountry,
    ).toBe("SS");
  });

  it("returns empty suggestions for text that is not a document", () => {
    expect(parseDocumentText("Shopping list: milk, eggs", today)).toMatchObject(
      {
        type: null,
        holderName: null,
        documentNumberLast4: null,
        issuingCountry: null,
        issueDate: null,
        suggestedTitle: null,
        fromMrz: false,
      },
    );
  });
});

describe("suggestTitle", () => {
  it("keeps acronyms and adds the country when there is no name", () => {
    expect(suggestTitle("national_id", "Sam", null)).toBe("Sam's ID card");
    expect(suggestTitle("vehicle_mot", "Sam", null)).toBe("Sam's MOT");
    expect(suggestTitle("passport", null, "SD")).toBe("Passport (Sudan)");
  });
});
