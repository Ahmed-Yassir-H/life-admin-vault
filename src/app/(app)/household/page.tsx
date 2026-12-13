import { Users } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Household" };

export default async function HouseholdPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Household"
        description="Invite family members and manage documents for children."
      />
      <EmptyState
        icon={Users}
        title="Just you for now"
        description="Invite family members and add dependents such as children."
      />
    </>
  );
}
