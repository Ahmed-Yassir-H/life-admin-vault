import { isIsoDate, type IsoDate } from "@/lib/domain/dates";

/**
 * Small helpers shared by the OCR parsers. Every regex quantifier is bounded,
 * so a huge or hostile input cannot make the regex engine backtrack for
 * seconds (see Dev Pattern "Fix - Regex backtracking on large input").
 */

const MAX_TEXT_LENGTH = 20_000;
const MAX_LINE_LENGTH = 300;

/**
 * Upper-cased (unless keepCase), trimmed, non-empty lines. Blank lines are dropped because OCR
 * often puts one between a label ("Date of expiry") and its value.
 */
export function toLines(
  text: string,
  { keepCase = false }: { keepCase?: boolean } = {},
): string[] {
  const limited = text.slice(0, MAX_TEXT_LENGTH);
  return (keepCase ? limited : limited.toUpperCase())
    .split(/\r?\n/)
    .map((line) => line.slice(0, MAX_LINE_LENGTH).trim())
    .filter(Boolean);
}

const MONTHS: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
  // Common non-English abbreviations seen on bilingual documents.
  FEV: 2,
  AVR: 4,
  MAI: 5,
  JUI: 7,
  AOU: 8,
};

const NUMERIC_DMY = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/g;
const NUMERIC_YMD = /\b(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})\b/g;
const DAY_MONTH_NAME =
  /\b(\d{1,2})\s{0,3}([A-Z]{3})[A-Z]{0,6}\.?(?:\s{0,3}\/\s{0,3}[A-Z]{3,9}\.?)?\s{0,3}(\d{4}|\d{2})\b/g;
const MONTH_NAME_DAY =
  /\b([A-Z]{3})[A-Z]{0,6}\.?\s{1,3}(\d{1,2}),?\s{1,3}(\d{4})\b/g;

/** All calendar dates written in one line of (upper-cased) text. */
export function datesInLine(line: string): { date: IsoDate; raw: string }[] {
  const found: { date: IsoDate; raw: string }[] = [];

  for (const m of line.matchAll(NUMERIC_YMD)) {
    const date = toIso(Number(m[1]), Number(m[2]), Number(m[3]));
    if (date) found.push({ date, raw: m[0] });
  }

  for (const m of line.matchAll(NUMERIC_DMY)) {
    let day = Number(m[1]);
    let month = Number(m[2]);
    // This app assumes UK order (day first). If the "month" is over 12 it
    // must be US order (month first), so swap.
    if (month > 12 && day <= 12) [day, month] = [month, day];
    const date = toIso(fullYear(m[3]!), month, day);
    if (date) found.push({ date, raw: m[0] });
  }

  for (const m of line.matchAll(DAY_MONTH_NAME)) {
    const month = MONTHS[m[2]!];
    const date = month ? toIso(fullYear(m[3]!), month, Number(m[1])) : null;
    if (date) found.push({ date, raw: m[0] });
  }

  for (const m of line.matchAll(MONTH_NAME_DAY)) {
    const month = MONTHS[m[1]!];
    const date = month ? toIso(Number(m[3]), month, Number(m[2])) : null;
    if (date) found.push({ date, raw: m[0] });
  }

  return found;
}

/** "31" -> 2031. Dates on current documents are in this century. */
function fullYear(year: string): number {
  return year.length === 2 ? 2000 + Number(year) : Number(year);
}

export function toIso(
  year: number,
  month: number,
  day: number,
): IsoDate | null {
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return isIsoDate(iso) ? iso : null;
}
