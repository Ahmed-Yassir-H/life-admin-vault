import { FileText } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Documents"
        description="Passports, licences, insurance and everything else with an expiry date."
      />
      <EmptyState
        icon={FileText}
        title="No documents yet"
        description="Document tracking arrives in the next phase. Soon you will add passports, licences and policies here."
      />
    </>
  );
}
