/**
 * Which reminder (if any) is due for one item today.
 *
 * Offsets are "days before" settings, for example [90, 30, 7].
 *
 * Rule: among the offsets that have been reached (daysLeft <= offset), only
 * the SMALLEST one is considered, and it is sent if it has not been sent for
 * this due date yet.
 *
 * Why the smallest:
 *   * A passport added 5 days before it expires gets ONE email ("in 5 days"),
 *     not three at once for the 90, 30 and 7 day settings.
 *   * If the daily job missed a day, the next run still sends it (catch-up).
 *   * Once the 7 day reminder went out, the old 30 and 90 day ones are never
 *     sent late: they are larger than the smallest reached offset.
 *
 * The caller passes the offsets already logged for THIS due date. When the
 * date changes (passport renewed), nothing is logged for the new date, so a
 * fresh set of reminders starts automatically.
 */
export function dueReminderOffset({
  daysLeft,
  offsets,
  alreadySent,
}: {
  daysLeft: number;
  offsets: readonly number[];
  alreadySent: readonly number[];
}): number | null {
  // Expired items are shown on the dashboard, not emailed every day.
  if (daysLeft < 0) return null;

  const reached = offsets.filter((offset) => daysLeft <= offset);
  if (reached.length === 0) return null;

  const target = Math.min(...reached);
  return alreadySent.includes(target) ? null : target;
}

/** "today", "tomorrow", "in 12 days": for email subjects and bodies. */
export function inDays(daysLeft: number): string {
  if (daysLeft <= 0) return "today";
  if (daysLeft === 1) return "tomorrow";
  return `in ${daysLeft} days`;
}
