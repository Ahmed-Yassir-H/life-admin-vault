import type { IsoDate } from "@/lib/domain/dates";

import { toIso } from "./text";

/**
 * Parser for the Machine Readable Zone (ICAO 9303): the two or three lines of
 * capital letters, digits and "<" at the bottom of passports and ID cards.
 *
 *   Passport (TD3), 2 x 44 characters:
 *     P<GBRSURNAME<<GIVEN<NAMES<<<<<<<<<<<<<<<<<<<<
 *     123456789<GBR8806046F3103120<<<<<<<<<<<<<<04
 *     number+check, nationality, birth+check, sex, expiry+check, ...
 *   ID card (TD1), 3 x 30 characters:
 *     I<GBR123456789<<<<<<<<<<<<<<<    code, issuer, number+check
 *     8806046F3103120GBR<<<<<<<<<<<    birth+check, sex, expiry+check
 *     SURNAME<<GIVEN<NAMES<<<<<<<<<<
 *
 * OCR rarely reads these lines perfectly ("<" becomes K or L, runs of "<"
 * shrink), so we do NOT rely on exact line lengths. We anchor on the run
 * "birth date + check digit + sex + expiry + check digit", which every format
 * contains, accept it only when BOTH check digits are correct, and read the
 * other fields relative to it. Every field we return has passed a check
 * digit or a strict pattern, or is left null.
 */

export type MrzResult = {
  expiry: IsoDate;
  /** "P" passport, "I"/"A"/"C" ID card, "V" visa; may have a 2nd letter. */
  documentCode: string | null;
  /** 3-letter issuing country (or nationality as a fallback). */
  country: string | null;
  /** Only returned when its check digit is correct. */
  documentNumber: string | null;
  surname: string | null;
  givenNames: string[];
};

/** ICAO check digit: weights 7, 3, 1 repeating; A=10 ... Z=35; "<" = 0. */
export function mrzCheckDigit(value: string): number {
  const weights = [7, 3, 1];
  let sum = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]!;
    const n =
      ch === "<"
        ? 0
        : ch >= "0" && ch <= "9"
          ? ch.charCodeAt(0) - 48
          : ch.charCodeAt(0) - 55;
    sum += n * weights[i % 3]!;
  }
  return sum % 10;
}

const MRZ_CORE = /(\d{6})(\d)([MFXK<])(\d{6})(\d)/g;

const compact = (line: string | undefined) =>
  (line ?? "").replace(/\s/g, "").replace(/«/g, "<");

export function parseMrz(lines: string[]): MrzResult[] {
  const results: MrzResult[] = [];

  lines.forEach((rawLine, index) => {
    const line = compact(rawLine);
    if (line.length < 20) return;

    for (const m of line.matchAll(MRZ_CORE)) {
      const [, birth, birthCheck, , expiry, expiryCheck] = m;
      if (mrzCheckDigit(birth!) !== Number(birthCheck)) continue;
      if (mrzCheckDigit(expiry!) !== Number(expiryCheck)) continue;

      const expiryDate = toIso(
        2000 + Number(expiry!.slice(0, 2)),
        Number(expiry!.slice(2, 4)),
        Number(expiry!.slice(4, 6)),
      );
      if (!expiryDate) continue;

      const start = m.index;
      const previous = compact(lines[index - 1]);
      const result: MrzResult = {
        expiry: expiryDate,
        documentCode: null,
        country: null,
        documentNumber: null,
        surname: null,
        givenNames: [],
      };

      if (start >= 13) {
        // Passport / TD2: number(9) + check + nationality(3) come first.
        result.documentNumber = checkedNumber(
          line.slice(start - 13, start - 4),
          line[start - 4],
        );
        const nationality = line.slice(start - 3, start);
        if (/^[A-Z]{1,3}<{0,2}$/.test(nationality))
          result.country = nationality;

        const header = /^([PIACV][A-Z<])([A-Z<]{3})(.*)$/.exec(previous);
        if (header) {
          result.documentCode = header[1]!.replace(/</g, "");
          result.country = header[2]!;
          Object.assign(result, parseNames(header[3]!));
        }
      } else if (start === 0) {
        // ID card (TD1): the line above holds code, issuer, number + check.
        const header = /^([IACV][A-Z<])([A-Z<]{3})([A-Z0-9<]{9})(\d)/.exec(
          previous,
        );
        if (header) {
          result.documentCode = header[1]!.replace(/</g, "");
          result.country = header[2]!;
          result.documentNumber = checkedNumber(header[3]!, header[4]);
        }
        const nationality = line.slice(15, 18);
        if (!result.country && /^[A-Z]{3}$/.test(nationality)) {
          result.country = nationality;
        }
        Object.assign(result, parseNames(compact(lines[index + 1])));
      }

      results.push(result);
    }
  });

  return results;
}

function checkedNumber(value: string, check: string | undefined) {
  if (!check || !/^[A-Z0-9<]{9}$/.test(value)) return null;
  if (mrzCheckDigit(value) !== Number(check)) return null;
  const number = value.replace(/<+$/, "");
  return number || null;
}

/**
 * "SURNAME<<GIVEN<NAMES<<<<<<" -> { surname, givenNames }.
 * Only clean reads are accepted: if OCR turned "<" into K or L we cannot tell
 * filler from real letters (is it "KARL" or "KAR<"?), so we return nothing
 * rather than a wrong name.
 */
function parseNames(field: string): Pick<MrzResult, "surname" | "givenNames"> {
  const match =
    /^([A-Z]{1,39}(?:<[A-Z]{1,39}){0,4})<<([A-Z]{1,39}(?:<[A-Z]{1,39}){0,4})?<*$/.exec(
      field,
    );
  if (!match) return { surname: null, givenNames: [] };
  return {
    surname: match[1]!.replace(/</g, " "),
    givenNames: match[2] ? match[2].split("<") : [],
  };
}
