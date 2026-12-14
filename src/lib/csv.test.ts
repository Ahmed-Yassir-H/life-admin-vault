import { describe, expect, it } from "vitest";

import { buildCsv, csvCell } from "./csv";

describe("csvCell", () => {
  it("quotes every cell and doubles inner quotes", () => {
    expect(csvCell('The "good" car')).toBe('"The ""good"" car"');
    expect(csvCell("a,b")).toBe('"a,b"');
  });

  it("turns empty values and booleans into readable text", () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
    expect(csvCell(true)).toBe('"Yes"');
    expect(csvCell(12.5)).toBe('"12.5"');
  });

  it("stops spreadsheet formulas from running", () => {
    for (const evil of ["=1+1", "+44", "-2", "@SUM(A1)", "\tx"]) {
      expect(csvCell(evil).startsWith(`"'`)).toBe(true);
    }
  });
});

describe("buildCsv", () => {
  it("starts with a byte order mark and uses CRLF line endings", () => {
    const csv = buildCsv([
      ["Name", "Owner"],
      ["Passport", "Zoë"],
    ]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1)).toBe('"Name","Owner"\r\n"Passport","Zoë"');
  });
});
