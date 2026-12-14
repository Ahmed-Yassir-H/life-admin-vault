import { CalendarCheck, PartyPopper } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { SavedToast } from "@/components/saved-toast";
import { Button } from "@/components/ui/button";
import { GettingStarted } from "@/features/dashboard/components/getting-started";
import {
  OverviewTiles,
  type Tile,
  TILE_ICONS,
} from "@/features/dashboard/components/overview-tiles";
import { Timeline } from "@/features/dashboard/components/timeline";
import { getDashboardData } from "@/features/dashboard/queries";
import {
  DocumentList,
  withStatus,
} from "@/features/documents/components/document-list";
import { requireUser } from "@/lib/auth/session";
import { totalsByCurrency } from "@/lib/domain/costs";
import { formatMoney } from "@/lib/domain/money";
import { buildTimeline, TIMELINE_DAYS } from "@/lib/domain/timeline";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Dashboard" };

const SAVED_MESSAGES = {
  household_deleted: "Household deleted.",
  left: "You left the household.",
};

export default async function DashboardPage() {
  const [user, household] = await Promise.all([
    requireUser(),
    getActiveHousehold(),
  ]);
  const data = await getDashboardData(household);
  const firstName = user.fullName?.split(" ")[0];

  const documents = withStatus(data.documents, household.today);
  const expired = documents.filter((d) => d.status === "expired");
  const expiringSoon = documents.filter((d) => d.status === "expiring_soon");
  const attention = [...expired, ...expiringSoon];

  const timeline = buildTimeline({
    documents: data.documents,
    subscriptions: data.subscriptions,
    today: household.today,
  });

  // Totals are per currency; the tile shows the household's main currency.
  const totals = totalsByCurrency(data.subscriptions);
  const main =
    totals.find((t) => t.currency === household.baseCurrency) ?? totals[0];
  const otherCurrencies = totals.length - (main ? 1 : 0);

  const tiles: Tile[] = [
    {
      label: "Expired",
      value: String(expired.length),
      hint: expired.length ? "Renew or update these" : "Nothing has expired",
      href: `${routes.documents}?status=expired`,
      icon: TILE_ICONS.expired,
      alert: expired.length > 0,
    },
    {
      label: "Expiring in 30 days",
      value: String(expiringSoon.length),
      hint: "Documents",
      href: `${routes.documents}?status=expiring_soon`,
      icon: TILE_ICONS.soon,
    },
    {
      label: "Subscriptions a month",
      value: main ? formatMoney(main.monthly, main.currency) : "None",
      hint: main
        ? `${main.count} active${otherCurrencies ? ` · +${otherCurrencies} other ${otherCurrencies === 1 ? "currency" : "currencies"}` : ""}`
        : "Add your first one",
      href: routes.subscriptions,
      icon: TILE_ICONS.money,
    },
    {
      label: `Next ${TIMELINE_DAYS} days`,
      value: String(timeline.length),
      hint: "Expiries and renewals",
      href: "#timeline",
      icon: TILE_ICONS.upcoming,
    },
  ];

  const steps = [
    {
      label: "Add your first document",
      done: data.documents.length > 0,
      href: `${routes.documents}/new`,
    },
    {
      label: "Add a photo or try the smart scan",
      done: data.photoCount > 0,
      href: data.documents[0]
        ? `${routes.documents}/${data.documents[0].id}`
        : `${routes.documents}/new`,
    },
    {
      label: "Track a subscription",
      done: data.subscriptions.length > 0,
      href: `${routes.subscriptions}/new`,
    },
    {
      label: "Invite your household or add a child",
      done: data.memberCount > 1 || data.dependentCount > 0,
      href: routes.household,
    },
    {
      label: "Keep email reminders switched on",
      done: data.remindersOn,
      href: routes.settings,
    },
  ];

  return (
    <>
      <SavedToast messages={SAVED_MESSAGES} />
      <PageHeader
        title={firstName ? `Hello, ${firstName}` : "Hello"}
        description={`Here is what needs your attention in ${household.name}.`}
      />

      <OverviewTiles tiles={tiles} />
      <GettingStarted steps={steps} />

      <div className="grid gap-6 xl:grid-cols-2">
        <section
          aria-labelledby="attention"
          className="flex min-w-0 flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="attention" className="font-medium">
              Needs attention
            </h2>
            {attention.length > 5 && (
              <Button asChild variant="link" size="sm">
                <Link href={routes.documents}>View all {attention.length}</Link>
              </Button>
            )}
          </div>
          {attention.length > 0 ? (
            <DocumentList documents={attention.slice(0, 5)} />
          ) : (
            <EmptyState
              icon={PartyPopper}
              title="All clear"
              description="No documents are expired or expiring in the next 30 days."
            />
          )}
        </section>

        <section
          id="timeline"
          aria-labelledby="timeline-heading"
          className="flex min-w-0 scroll-mt-20 flex-col gap-3"
        >
          <h2 id="timeline-heading" className="font-medium">
            Next {TIMELINE_DAYS} days
          </h2>
          {timeline.length > 0 ? (
            <Timeline events={timeline} />
          ) : (
            <EmptyState
              icon={CalendarCheck}
              title="Nothing coming up"
              description={`No expiries or renewals in the next ${TIMELINE_DAYS} days.`}
            />
          )}
        </section>
      </div>
    </>
  );
}
