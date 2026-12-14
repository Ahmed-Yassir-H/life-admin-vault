/**
 * Money helpers. Amounts are stored as integers in the currency's minor unit
 * (pence, cents). Floats cannot represent 0.10 exactly, so 0.1 + 0.2 would
 * become 0.30000000000000004 and totals would drift.
 *
 * Not every currency has 2 decimals: JPY has 0 and KWD has 3, so the number
 * of decimals always comes from Intl for that currency.
 */

const LOCALE = "en-GB";

export function currencyDigits(currency: string): number {
  try {
    return (
      new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency,
      }).resolvedOptions().maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

export function isCurrencyCode(value: string): boolean {
  if (!/^[A-Z]{3}$/.test(value)) return false;
  try {
    new Intl.NumberFormat(LOCALE, { style: "currency", currency: value });
    return Intl.supportedValuesOf("currency").includes(value);
  } catch {
    return false;
  }
}

/**
 * "12.99" (GBP) -> 1299, "1,200" (JPY) -> 1200. Uses string maths, never
 * floating point, so "0.29" is exactly 29. Returns null for invalid input or
 * more decimals than the currency allows.
 */
export function toMinorUnits(amount: string, currency: string): number | null {
  const digits = currencyDigits(currency);
  const cleaned = amount.trim().replace(/[,\s]/g, "");
  const match = /^(\d{1,9})(?:\.(\d{1,3}))?$/.exec(cleaned);
  if (!match) return null;
  const [, whole, fraction = ""] = match;
  if (fraction.length > digits) return null;
  return (
    Number(whole) * 10 ** digits + Number(fraction.padEnd(digits, "0") || 0)
  );
}

/** 1299 (GBP) -> "12.99", for putting back into a form field. */
export function fromMinorUnits(minor: number, currency: string): string {
  const digits = currencyDigits(currency);
  if (digits === 0) return String(minor);
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(Math.round(minor));
  const whole = Math.floor(abs / 10 ** digits);
  const fraction = String(abs % 10 ** digits).padStart(digits, "0");
  return `${sign}${whole}.${fraction}`;
}

/** 1299, "GBP" -> "£12.99". Fixed locale so server and browser agree. */
export function formatMoney(minor: number, currency: string): string {
  const digits = currencyDigits(currency);
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Math.round(minor) / 10 ** digits);
}
