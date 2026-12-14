import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { listPeople } from "@/features/documents/queries";
import { SubscriptionForm } from "@/features/subscriptions/components/subscription-form";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Add subscription" };

export default async function NewSubscriptionPage() {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) redirect(routes.subscriptions);
  const people = await listPeople(household.id);

  return (
    <>
      <PageHeader
        title="Add subscription"
        description="Anything you pay for regularly: streaming, apps, gym, phone, insurance."
      />
      <SubscriptionForm
        people={people}
        baseCurrency={household.baseCurrency}
        defaultValues={{
          name: "",
          amount: "",
          currency: household.baseCurrency,
          billingCycle: "monthly",
          nextRenewalDate: "",
          category: "streaming",
          personId: "",
          paymentMethodLabel: "",
          isActive: true,
          remindersEnabled: true,
          notes: "",
        }}
      />
    </>
  );
}
