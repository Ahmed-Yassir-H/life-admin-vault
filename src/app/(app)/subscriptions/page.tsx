import { CreditCard } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Subscriptions" };

export default async function SubscriptionsPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Subscriptions"
        description="See what you pay each month and what renews next."
      />
      <EmptyState
        icon={CreditCard}
        title="No subscriptions yet"
        description="Track streaming, software and other bills here, with monthly and yearly totals."
      />
    </>
  );
}
