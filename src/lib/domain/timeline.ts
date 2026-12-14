import { daysBetween, type IsoDate } from "./dates";
import { nextRenewal } from "./renewal";

import type { BillingCycle } from "@/types/db";

/**
 * One upcoming date on the dashboard timeline: a document expiring or a
 * subscription renewing. Pure function: the page passes in rows from the
 * database and today's date in the user's time zone.
 */
export type TimelineEvent = {
  id: string;
  kind: "document" | "subscription";
  title: string;
  date: IsoDate;
  daysLeft: number;
  href: string;
  person: { display_name: string; color: string } | null;
};

type DocumentLike = {
  id: string;
  title: string;
  expiry_date: string | null;
  person: { display_name: string; color: string } | null;
};

type SubscriptionLike = {
  id: string;
  name: string;
  next_renewal_date: string;
  billing_cycle: BillingCycle;
  is_active: boolean;
  person: { display_name: string; color: string } | null;
};

export const TIMELINE_DAYS = 90;

export function buildTimeline({
  documents,
  subscriptions,
  today,
  days = TIMELINE_DAYS,
}: {
  documents: DocumentLike[];
  subscriptions: SubscriptionLike[];
  today: IsoDate;
  days?: number;
}): TimelineEvent[] {
  const events: TimelineEvent[] = [];

  for (const doc of documents) {
    if (!doc.expiry_date) continue;
    const daysLeft = daysBetween(today, doc.expiry_date);
    // Already expired items belong in "Needs attention", not the timeline.
    if (daysLeft < 0 || daysLeft > days) continue;
    events.push({
      id: `document-${doc.id}`,
      kind: "document",
      title: doc.title,
      date: doc.expiry_date,
      daysLeft,
      href: `/documents/${doc.id}`,
      person: doc.person,
    });
  }

  for (const sub of subscriptions) {
    if (!sub.is_active) continue;
    // Only the NEXT payment: a weekly plan would otherwise fill the
    // timeline with 13 identical rows.
    const date = nextRenewal(sub.next_renewal_date, sub.billing_cycle, today);
    const daysLeft = daysBetween(today, date);
    if (daysLeft > days) continue;
    events.push({
      id: `subscription-${sub.id}`,
      kind: "subscription",
      title: sub.name,
      date,
      daysLeft,
      href: `/subscriptions/${sub.id}/edit`,
      person: sub.person,
    });
  }

  // Soonest first; on the same day, documents before subscriptions.
  return events.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.kind === b.kind
        ? a.title.localeCompare(b.title)
        : a.kind === "document"
          ? -1
          : 1),
  );
}

/** Groups events by calendar month, keeping order: [["2027-01", [...]], ...] */
export function groupByMonth(events: TimelineEvent[]) {
  const groups = new Map<string, TimelineEvent[]>();
  for (const event of events) {
    const month = event.date.slice(0, 7);
    groups.set(month, [...(groups.get(month) ?? []), event]);
  }
  return [...groups.entries()];
}
