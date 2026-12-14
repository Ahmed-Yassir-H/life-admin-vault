import { CreditCard, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { SavedToast } from "@/components/saved-toast";
import { Button } from "@/components/ui/button";
import { CostSummary } from "@/features/subscriptions/components/cost-summary";
import {
  describeRenewal,
  SubscriptionList,
  withNextRenewal,
} from "@/features/subscriptions/components/subscription-list";
import { listSubscriptions } from "@/features/subscriptions/queries";
import { totalsByCurrency } from "@/lib/domain/costs";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Subscriptions" };

const SAVED_MESSAGES = {
  created: "Subscription added",
  updated: "Changes saved",
};

export default async function SubscriptionsPage({
  searchParams,
}: PageProps<"/subscriptions">) {
  const household = await getActiveHousehold();
  const { currency: currencyParam } = await searchParams;
  const subscriptions = withNextRenewal(
    await listSubscriptions(household.id),
    household.today,
  );
  const editable = canEdit(household.role);

  const totals = totalsByCurrency(subscriptions);
  // ?currency=EUR picks the breakdown; otherwise the household's currency.
  const wanted =
    typeof currencyParam === "string" ? currencyParam.toUpperCase() : null;
  const selected =
    totals.find((t) => t.currency === wanted) ??
    totals.find((t) => t.currency === household.baseCurrency) ??
    totals[0];

  const active = subscriptions.filter((s) => s.is_active);
  const next = active[0];

  const addButton = editable ? (
    <Button asChild>
      <Link href={`${routes.subscriptions}/new`}>
        <Plus aria-hidden /> Add subscription
      </Link>
    </Button>
  ) : null;

  return (
    <>
      <SavedToast messages={SAVED_MESSAGES} />
      <PageHeader
        title="Subscriptions"
        description="See what you pay each month and what renews next."
        actions={subscriptions.length > 0 ? addButton : null}
      />

      {subscriptions.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No subscriptions yet"
          description={
            editable
              ? "Add streaming, software, gym and phone plans to see your real monthly and yearly spend."
              : "Nobody has added subscriptions to this household yet."
          }
          action={addButton}
        />
      ) : (
        <>
          {selected && (
            <CostSummary
              totals={totals}
              selected={selected}
              activeCount={active.length}
              pausedCount={subscriptions.length - active.length}
              nextUp={
                next
                  ? {
                      name: next.name,
                      when: describeRenewal(next.renewsOn, household.today),
                    }
                  : null
              }
            />
          )}
          <section
            aria-labelledby="all-subscriptions"
            className="flex flex-col gap-3"
          >
            <h2 id="all-subscriptions" className="font-medium">
              All subscriptions
            </h2>
            <SubscriptionList
              subscriptions={subscriptions}
              today={household.today}
              editable={editable}
            />
          </section>
        </>
      )}
    </>
  );
}
