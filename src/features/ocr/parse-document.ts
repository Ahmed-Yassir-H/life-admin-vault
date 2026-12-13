import { DOCUMENT_TYPE_META } from "@/features/documents/constants";
import { lastFour } from "@/features/documents/schema";
import {
  COUNTRY_CODES,
  type CountryCode,
  countryFromAlpha3,
  countryName,
} from "@/lib/data/countries";
import type { IsoDate } from "@/lib/domain/dates";
import type { DocumentType } from "@/types/db";

import { type DateCandidate, extractExpiryCandidates } from "./extract-dates";
import { type MrzResult, parseMrz } from "./mrz";
import { datesInLine, toLines } from "./text";

/**
 * Everything smart scan could read from a document photo. Every field is a
 * SUGGESTION: the form shows it and the user confirms by saving. A field is
 * null when we are not reasonably sure, because a wrong value the user does
 * not notice is worse than an empty field.
 */
export type ScannedDetails = {
  type: DocumentType | null;
  holderName: { given: string; surname: string | null } | null;
  /** Privacy: only the last 4 characters ever leave this function. */
  documentNumberLast4: string | null;
  issuingCountry: CountryCode | null;
  issueDate: IsoDate | null;
  expiryCandidates: DateCandidate[];
  suggestedTitle: string | null;
  /** True when the machine readable zone was read and checked. */
  fromMrz: boolean;
};

export function parseDocumentText(
  text: string,
  today: IsoDate,
): ScannedDetails {
  const lines = toLines(text);
  // Same lines with their original letter case, used for names (see below).
  const originalLines = toLines(text, { keepCase: true });
  const mrz = parseMrz(lines)[0] ?? null;
  const expiryCandidates = extractExpiryCandidates(text, today);

  const type = typeFromMrz(mrz) ?? typeFromText(lines);
  const holderName = nameFromMrz(mrz) ?? nameFromText(lines, originalLines);
  const issuingCountry =
    (mrz?.country ? countryFromAlpha3(mrz.country) : null) ??
    countryFromText(lines);
  const number = mrz?.documentNumber ?? numberFromText(lines);
  const bestExpiry = expiryCandidates[0]?.date ?? null;
  const issueDate = issueDateFromText(lines, today, bestExpiry);

  return {
    type,
    holderName,
    documentNumberLast4: number ? lastFour(number) : null,
    issuingCountry,
    issueDate,
    // A date already recognised as the issue date (or anything before it)
    // cannot be the expiry date, so do not offer it as one.
    expiryCandidates: issueDate
      ? expiryCandidates.filter((c) => c.date > issueDate)
      : expiryCandidates,
    suggestedTitle: suggestTitle(
      type,
      holderName?.given ?? null,
      issuingCountry,
    ),
    fromMrz: mrz !== null,
  };
}

// ---------------------------------------------------------------------------
// Document type
// ---------------------------------------------------------------------------

function typeFromMrz(mrz: MrzResult | null): DocumentType | null {
  const code = mrz?.documentCode;
  if (!code) return null;
  if (code.startsWith("P")) return "passport";
  if (code.startsWith("V")) return "visa";
  // UK and EU residence permits use codes such as "IR" or "AR".
  if (/^[IAC]R$/.test(code)) return "residence_permit";
  if (/^[IAC]/.test(code)) return "national_id";
  return null;
}

// Most specific first: "residence permit" cards also say "card".
const TYPE_KEYWORDS: [RegExp, DocumentType][] = [
  [/RESIDENCE\s{0,2}PERMIT|TITRE\s{0,2}DE\s{0,2}SEJOUR/, "residence_permit"],
  [
    /DRIVING\s{0,2}LICEN[CS]E|DRIVER'?S?\s{0,2}LICEN[CS]E|PERMIS\s{0,2}DE\s{0,2}CONDUIRE/,
    "driving_licence",
  ],
  [/PASSPORT|PASSEPORT|PASAPORTE|REISEPASS/, "passport"],
  [
    /IDENTITY\s{0,2}CARD|NATIONAL\s{0,2}ID|\bID\s{0,2}CARD|CARTE\s{0,2}NATIONALE|CARTE\s{0,2}D.IDENTIT/,
    "national_id",
  ],
  [/BIRTH\s{0,2}CERTIFICATE/, "birth_certificate"],
  [/\bGHIC\b|\bEHIC\b|HEALTH\s{0,2}(INSURANCE\s{0,2})?CARD/, "health_card"],
  [/\bVISA\b/, "visa"],
  [/WARRANTY|GUARANTEE/, "warranty"],
  [/\bMOT\b/, "vehicle_mot"],
  [/VEHICLE\s{0,2}TAX|ROAD\s{0,2}TAX/, "vehicle_tax"],
  [/INSURANCE|POLICY\s{0,2}(NO|NUMBER)/, "insurance_policy"],
];

function typeFromText(lines: string[]): DocumentType | null {
  const text = lines.join(" ");
  return TYPE_KEYWORDS.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

// ---------------------------------------------------------------------------
// Holder name
// ---------------------------------------------------------------------------

function nameFromMrz(mrz: MrzResult | null): ScannedDetails["holderName"] {
  if (!mrz?.givenNames[0]) return null;
  return {
    given: titleCase(mrz.givenNames.join(" ")),
    surname: mrz.surname ? titleCase(mrz.surname) : null,
  };
}

// Labels may sit anywhere in a line: on bilingual documents the other
// language (for example Arabic, which this scanner cannot read) turns into
// stray letters around them.
const SURNAME_LABEL = /\b(SURNAME|LAST\s{0,2}NAME|FAMILY\s{0,2}NAME)\b/;
const GIVEN_LABEL =
  /\b(GIVEN\s{0,2}NAMES?|FIRST\s{0,2}NAMES?|FORENAMES?|PRENOMS?)\b/;
const FULL_NAME_LABEL = /\b(FULL\s{0,2})?NAME\b/;

const LABEL_WORDS = new Set(
  (
    "NAME NAMES SURNAME GIVEN FIRST LAST FAMILY FORENAME FORENAMES FULL NOM " +
    "PRENOM PRENOMS DATE BIRTH SEX NATIONALITY PASSPORT TYPE CODE STATE PLACE " +
    "ISSUE EXPIRY AUTHORITY NUMBER HOLDER SIGNATURE REPUBLIC KINGDOM UNITED " +
    "CARD IDENTITY NATIONAL DRIVING LICENCE LICENSE"
  ).split(" "),
);

/**
 * Picks the most name-like run of words from a line. Names on documents are
 * printed in CAPITALS, while the stray letters OCR makes out of text it
 * cannot read are usually mixed case, so we use the ORIGINAL letter case:
 * only all-capital words count (or Title Case words after "Name:").
 */
function cleanName(text: string, allowTitleCase: boolean): string | null {
  const word = allowTitleCase
    ? /^([A-Z][A-Z'-]{2,29}|[A-Z][a-z'-]{2,29})$/
    : /^[A-Z][A-Z'-]{2,29}$/;
  let best: string[] = [];
  let run: string[] = [];
  for (const token of text.replace(/[^A-Za-z' -]/g, " ").split(/\s+/)) {
    if (word.test(token) && !LABEL_WORDS.has(token.toUpperCase())) {
      run.push(token);
      if (run.length > best.length) best = [...run];
    } else {
      run = [];
    }
  }
  return best.length ? best.slice(0, 4).join(" ") : null;
}

/**
 * Value for a label: text after a colon on the same line, otherwise the next
 * line, otherwise the rest of the label's own line.
 */
function nameAfter(
  label: RegExp,
  lines: string[],
  originalLines: string[],
): string | null {
  for (let i = 0; i < lines.length; i++) {
    const match = label.exec(lines[i]!);
    if (!match) continue;
    const original = originalLines[i] ?? "";
    const colon = original.indexOf(":", match.index);
    const name =
      (colon >= 0 ? cleanName(original.slice(colon + 1), true) : null) ??
      cleanName(originalLines[i + 1] ?? "", false) ??
      cleanName(original.slice(match.index + match[0].length), false);
    if (name) return name;
  }
  return null;
}

function nameFromText(
  lines: string[],
  originalLines: string[],
): ScannedDetails["holderName"] {
  const given = nameAfter(GIVEN_LABEL, lines, originalLines);
  const surname = nameAfter(SURNAME_LABEL, lines, originalLines);
  if (given) {
    return {
      given: titleCase(given),
      surname: surname ? titleCase(surname) : null,
    };
  }

  const full = nameAfter(FULL_NAME_LABEL, lines, originalLines);
  if (full) {
    const [first, ...rest] = full.split(/\s+/);
    return {
      given: titleCase(first!),
      surname: rest.length ? titleCase(rest.join(" ")) : null,
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Issuing country (when there is no machine readable zone)
// ---------------------------------------------------------------------------

const STATE_CODE_LABEL =
  /\b(CODE\s{0,2}OF\s{0,2}(ISSUING\s{0,2})?STATE|COUNTRY\s{0,2}CODE|ISSUING\s{0,2}(STATE|COUNTRY))\b/;
const HEADER_LINE = /\b(REPUBLIC|KINGDOM|EMIRATES|FEDERATION|STATE\s{0,2}OF)\b/;

function countryFromText(lines: string[]): CountryCode | null {
  // "Code of State: SDN", with the code on the same line or the next one.
  for (let i = 0; i < lines.length; i++) {
    if (!STATE_CODE_LABEL.test(lines[i]!)) continue;
    const tokens = `${lines[i]} ${lines[i + 1] ?? ""}`.split(/[^A-Z<]+/);
    for (const token of tokens) {
      const country = /^[A-Z]{3}$/.test(token)
        ? countryFromAlpha3(token)
        : null;
      if (country) return country;
    }
  }

  // "REPUBLIC OF THE SUDAN" style headers: find the longest country name.
  const header = lines
    .filter((line, i) => i < 3 || HEADER_LINE.test(line))
    .join(" ");
  let best: { code: CountryCode; length: number } | null = null;
  for (const code of COUNTRY_CODES) {
    const name = countryName(code).toUpperCase();
    if (name.length < 4 || (best && name.length <= best.length)) continue;
    if (new RegExp(`\\b${escapeRegExp(name)}\\b`).test(header)) {
      best = { code, length: name.length };
    }
  }
  return best?.code ?? null;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ---------------------------------------------------------------------------
// Document number and issue date
// ---------------------------------------------------------------------------

const NUMBER_LABEL =
  /(PASSPORT|DOCUMENT|DOC|CARD|LICEN[CS]E|POLICY|CERTIFICATE)\s{0,2}(NO|NUMBER|NUM|N°|#)\.?/;
const NUMBER_VALUE = /\b(?=[A-Z0-9]{6,18}\b)[A-Z]{0,6}\d[A-Z0-9]{4,17}\b/;

function numberFromText(lines: string[]): string | null {
  for (let i = 0; i < lines.length; i++) {
    const label = NUMBER_LABEL.exec(lines[i]!);
    if (!label) continue;
    const sameLine = lines[i]!.slice(label.index + label[0].length);
    const value =
      NUMBER_VALUE.exec(sameLine) ?? NUMBER_VALUE.exec(lines[i + 1] ?? "");
    if (value) return value[0];
  }
  return null;
}

const ISSUE_LABEL =
  /\b(DATE\s{0,2}OF\s{0,2}ISSUE|ISSUE\s{0,2}DATE|ISSUED(\s{0,2}ON)?|DATE\s{0,2}D.(EMISSION|DELIVRANCE)|4A)\b/;

function issueDateFromText(
  lines: string[],
  today: IsoDate,
  expiry: IsoDate | null,
): IsoDate | null {
  for (let i = 0; i < lines.length; i++) {
    if (!ISSUE_LABEL.test(lines[i]!)) continue;
    // The value is on the label's line, or the line below it.
    const dates = [
      ...datesInLine(lines[i]!),
      ...datesInLine(lines[i + 1] ?? ""),
    ].map((d) => d.date);
    // Issue dates are in the past and before the expiry date.
    const match = dates.find((d) => d <= today && (!expiry || d < expiry));
    if (match) return match;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Title suggestion
// ---------------------------------------------------------------------------

/** "Ahmed's passport", "ID card (Sudan)" or just "Passport". */
export function suggestTitle(
  type: DocumentType | null,
  givenName: string | null,
  country: CountryCode | null,
): string | null {
  if (!type) return null;
  const label = DOCUMENT_TYPE_META[type].label;
  const firstName = givenName?.split(" ")[0];
  if (firstName) return `${firstName}'s ${lowerFirst(label)}`;
  if (country) return `${label} (${countryName(country)})`;
  return label;
}

/** Keeps acronyms such as "ID card" and "MOT" as they are. */
function lowerFirst(label: string) {
  return /^[A-Z]{2}/.test(label)
    ? label
    : label.charAt(0).toLowerCase() + label.slice(1);
}

function titleCase(value: string) {
  return value
    .toLowerCase()
    .replace(
      /(^|[\s'-])([a-z])/g,
      (_, sep: string, ch: string) => sep + ch.toUpperCase(),
    )
    .trim();
}
