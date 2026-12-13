import { daysBetween, type IsoDate } from "./dates";

/**
 * Status of anything with an expiry date (documents) or a due date.
 *
 * The status is CALCULATED, never stored: a stored "valid" would silently go
 * stale at midnight. Calculating it from the expiry date and today's date is
 * cheap, always correct, and easy to test.
 */
export type ExpiryStatus = "valid" | "expiring_soon" | "expired" | "no_expiry";

/** Items expiring within this many days count as "expiring soon". */
export const EXPIRING_SOON_DAYS = 30;

export type ExpiryInfo = {
  status: ExpiryStatus;
  /** Days until expiry; negative once expired; null when there is no date. */
  daysLeft: number | null;
};

export function getExpiryStatus(
  expiryDate: IsoDate | null | undefined,
  today: IsoDate,
  soonDays: number = EXPIRING_SOON_DAYS,
): ExpiryInfo {
  if (!expiryDate) return { status: "no_expiry", daysLeft: null };

  const daysLeft = daysBetween(today, expiryDate);

  // A document is still valid ON its expiry date; it is expired the day after.
  if (daysLeft < 0) return { status: "expired", daysLeft };
  if (daysLeft <= soonDays) return { status: "expiring_soon", daysLeft };
  return { status: "valid", daysLeft };
}

/** Short human phrase: "Expires in 12 days", "Expired yesterday"... */
export function describeExpiry(daysLeft: number | null): string {
  if (daysLeft === null) return "No expiry date";
  if (daysLeft === 0) return "Expires today";
  if (daysLeft === 1) return "Expires tomorrow";
  if (daysLeft === -1) return "Expired yesterday";

  const future = daysLeft > 0;
  const span = humanSpan(Math.abs(daysLeft));
  return future ? `Expires in ${span}` : `Expired ${span} ago`;
}

function humanSpan(days: number): string {
  if (days < 60) return `${days} days`;
  if (days < 730) return `${Math.round(days / 30.44)} months`;
  return `${Math.floor(days / 365.25)} years`;
}

/** Sort key so the most urgent items come first. */
export const STATUS_ORDER: Record<ExpiryStatus, number> = {
  expired: 0,
  expiring_soon: 1,
  valid: 2,
  no_expiry: 3,
};
