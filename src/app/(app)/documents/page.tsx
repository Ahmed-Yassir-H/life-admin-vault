import { FileText, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  DocumentList,
  withStatus,
} from "@/features/documents/components/document-list";
import { listDocuments } from "@/features/documents/queries";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage() {
  const household = await getActiveHousehold();
  const documents = withStatus(
    await listDocuments(household.id),
    household.today,
  );
  const editable = canEdit(household.role);

  const expired = documents.filter((d) => d.status === "expired").length;
  const expiringSoon = documents.filter(
    (d) => d.status === "expiring_soon",
  ).length;

  const addButton = editable ? (
    <Button asChild>
      <Link href={`${routes.documents}/new`}>
        <Plus aria-hidden /> Add document
      </Link>
    </Button>
  ) : null;

  return (
    <>
      <PageHeader
        title="Documents"
        description={`Passports, licences, policies and more for ${household.name}.`}
        actions={documents.length > 0 ? addButton : null}
      />

      {documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description={
            editable
              ? "Add your first passport, licence or insurance policy and we will keep an eye on its expiry date."
              : "Nobody has added documents to this household yet."
          }
          action={addButton}
        />
      ) : (
        <>
          {(expired > 0 || expiringSoon > 0) && (
            <div
              className="flex flex-wrap items-center gap-2 text-sm"
              role="status"
            >
              {expired > 0 && (
                <span className="flex items-center gap-1.5">
                  <StatusBadge status="expired" /> {expired}
                </span>
              )}
              {expiringSoon > 0 && (
                <span className="flex items-center gap-1.5">
                  <StatusBadge status="expiring_soon" /> {expiringSoon}
                </span>
              )}
              <span className="text-muted-foreground">
                of {documents.length} documents need attention
              </span>
            </div>
          )}
          <DocumentList documents={documents} />
        </>
      )}
    </>
  );
}
