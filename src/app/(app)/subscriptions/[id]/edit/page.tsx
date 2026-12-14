import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { listPeople } from "@/features/documents/queries";
import { DeleteSubscriptionButton } from "@/features/subscriptions/components/delete-subscription-button";
import { SubscriptionForm } from "@/features/subscriptions/components/subscription-form";
import { getSubscription } from "@/features/subscriptions/queries";
import { subscriptionIdSchema } from "@/features/subscriptions/schema";
import { fromMinorUnits } from "@/lib/domain/money";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Edit subscription" };

export default async function EditSubscriptionPage({
  params,
}: PageProps<"/subscriptions/[id]/edit">) {
  const { id } = await params;
  if (!subscriptionIdSchema.safeParse(id).success) notFound();

  const household = await getActiveHousehold();
  if (!canEdit(household.role)) redirect(routes.subscriptions);

  const [subscription, people] = await Promise.all([
    getSubscription(household.id, id),
    listPeople(household.id),
  ]);
  if (!subscription) notFound();

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link href={routes.subscriptions}>
          <ArrowLeft aria-hidden /> All subscriptions
        </Link>
      </Button>
      <PageHeader
        title="Edit subscription"
        description={subscription.name}
        actions={
          <DeleteSubscriptionButton
            id={subscription.id}
            name={subscription.name}
          />
        }
      />
      <SubscriptionForm
        people={people}
        subscriptionId={subscription.id}
        baseCurrency={household.baseCurrency}
        defaultValues={{
          name: subscription.name,
          amount: fromMinorUnits(
            subscription.amount_minor,
            subscription.currency,
          ),
          currency: subscription.currency,
          billingCycle: subscription.billing_cycle,
          nextRenewalDate: subscription.next_renewal_date,
          category: subscription.category,
          personId: subscription.person_id ?? "",
          paymentMethodLabel: subscription.payment_method_label ?? "",
          isActive: subscription.is_active,
          remindersEnabled: subscription.reminders_enabled,
          notes: subscription.notes ?? "",
        }}
      />
    </>
  );
}
