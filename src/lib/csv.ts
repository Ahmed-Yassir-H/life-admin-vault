/**
 * Builds a CSV file that opens correctly in Excel, Numbers and Sheets.
 * Dev Pattern "Fix - CSV encoding":
 *  - starts with a UTF-8 byte order mark, or Excel garbles accents and
 *    non Latin text ("Zoë" becomes "ZoÃ«");
 *  - every cell is quoted, and quotes inside are doubled;
 *  - cells starting with = + - @ tab or CR get a leading apostrophe, so a
 *    document named "=HYPERLINK(...)" is shown as text, never run as a
 *    formula (CSV formula injection).
 */
export type CsvCell = string | number | boolean | null | undefined;

const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value: CsvCell): string {
  let text =
    typeof value === "boolean" ? (value ? "Yes" : "No") : String(value ?? "");
  if (FORMULA_START.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildCsv(rows: CsvCell[][]): string {
  return "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
