import { addDays, daysBetween, type IsoDate } from "@/lib/domain/dates";

import { parseMrz } from "./mrz";
import { datesInLine, toLines } from "./text";

export { mrzCheckDigit } from "./mrz";

/**
 * Finds dates in OCR text from a document photo and ranks which one is most
 * likely the EXPIRY date. Pure function: no OCR library here, so it is fast
 * and fully unit tested with realistic OCR output.
 *
 * Signals, strongest first:
 *   1. Machine Readable Zone (the <<< lines on passports and ID cards). The
 *      expiry date has a check digit, so a correct read is near certain.
 *   2. Dates next to a label such as "Date of expiry", "Valid until" or the
 *      UK driving licence field "4b".
 *   3. Any other date, preferring future dates and the latest one.
 * Dates next to "birth" or "issue" labels are pushed down.
 */

export type DateCandidate = {
  date: IsoDate;
  /** Higher is more likely to be the expiry date. */
  score: number;
  source: "mrz" | "labelled" | "text";
};

const MAX_RESULTS = 3;

const EXPIRY_LABEL =
  /\b(EXPIR\w{0,6}|EXP|VALID\s{0,2}(UNTIL|TO|THRU|THROUGH)|END\s{0,2}DATE|RENEWAL|DUE|4B)\b/;
const OTHER_LABEL =
  /\b(BIRTH|DOB|BORN|ISSUE\w{0,3}|ISSUED|START\w{0,3}|FROM|4A)\b/;

export function extractExpiryCandidates(
  text: string,
  today: IsoDate,
): DateCandidate[] {
  const lines = toLines(text);

  const candidates: DateCandidate[] = [
    ...fromMrz(lines),
    ...fromText(lines, today),
  ];

  // Keep the best score for each distinct date, then rank.
  const best = new Map<IsoDate, DateCandidate>();
  for (const candidate of candidates) {
    if (!isPlausible(candidate.date, today)) continue;
    const current = best.get(candidate.date);
    if (!current || candidate.score > current.score) {
      best.set(candidate.date, candidate);
    }
  }

  return [...best.values()]
    .sort((a, b) => b.score - a.score || (a.date < b.date ? 1 : -1))
    .slice(0, MAX_RESULTS);
}

function fromMrz(lines: string[]): DateCandidate[] {
  return parseMrz(lines).map((mrz) => ({
    date: mrz.expiry,
    score: 100,
    source: "mrz" as const,
  }));
}

// ---------------------------------------------------------------------------
// Dates written in the visible text
// ---------------------------------------------------------------------------

function fromText(lines: string[], today: IsoDate): DateCandidate[] {
  const results: DateCandidate[] = [];

  lines.forEach((line, index) => {
    // Labels sit on the same line or on the line just above the value.
    const sameLineExpiry = EXPIRY_LABEL.test(line);
    const nearExpiry =
      sameLineExpiry || EXPIRY_LABEL.test(lines[index - 1] ?? "");
    const nearOther = OTHER_LABEL.test(line) && !sameLineExpiry;

    for (const { date } of datesInLine(line)) {
      let score = 10;
      if (nearExpiry) score += 50;
      if (nearOther) score -= 40;
      if (daysBetween(today, date) >= 0) score += 20;
      results.push({
        date,
        score,
        source: nearExpiry ? "labelled" : "text",
      });
    }
  });

  return results;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Ignore dates too far in the past or future to be a real expiry date. */
function isPlausible(date: IsoDate, today: IsoDate): boolean {
  return date >= addDays(today, -365 * 15) && date <= addDays(today, 365 * 30);
}
