/**
 * Date helpers for calendar dates ("2031-03-12"), with no time of day.
 *
 * Expiry and renewal dates are plain calendar dates. Turning them into
 * JavaScript Date objects in local time causes classic bugs (a date shifting
 * by one day across time zones or daylight saving changes), so all maths here
 * happens in UTC on whole days, and "today" is worked out in the user's own
 * time zone.
 */

/** A calendar date in ISO format, for example "2031-03-12". */
export type IsoDate = string;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** True for a real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isIsoDate(value: string): value is IsoDate {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d!));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m! - 1 &&
    date.getUTCDate() === d
  );
}

function toUtcMs(date: IsoDate): number {
  if (!isIsoDate(date)) throw new RangeError(`Invalid ISO date: ${date}`);
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!);
}

function fromUtcMs(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Today's date in a given IANA time zone, such as "Europe/London". */
export function todayInTimeZone(
  timeZone: string,
  now: Date = new Date(),
): IsoDate {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtcMs(toUtcMs(date) + days * MS_PER_DAY);
}

const displayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  // Fixed locale and time zone: the server and the browser print the same
  // text, so React never sees a hydration mismatch.
  timeZone: "UTC",
});

/** "12 Mar 2031". */
export function formatDate(date: IsoDate): string {
  return displayFormat.format(new Date(toUtcMs(date)));
}
