import { FileText, Plus, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { DocumentFilters } from "@/features/documents/components/document-filters";
import {
  DocumentList,
  withStatus,
} from "@/features/documents/components/document-list";
import {
  filterDocuments,
  hasActiveFilters,
  parseDocumentFilters,
} from "@/features/documents/filters";
import { listDocuments, listPeople } from "@/features/documents/queries";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage({
  searchParams,
}: PageProps<"/documents">) {
  const household = await getActiveHousehold();
  const filters = parseDocumentFilters(await searchParams);
  const [rows, people] = await Promise.all([
    listDocuments(household.id),
    listPeople(household.id),
  ]);

  const documents = withStatus(rows, household.today);
  const visible = filterDocuments(documents, filters);
  const filtering = hasActiveFilters(filters);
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
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {/* The counts are shortcuts to the matching filter. */}
              {expired > 0 && (
                <Link
                  href={`${routes.documents}?status=expired`}
                  className="flex items-center gap-1.5 rounded-full hover:opacity-80"
                  aria-label={`Show ${expired} expired ${expired === 1 ? "document" : "documents"}`}
                >
                  <StatusBadge status="expired" /> {expired}
                </Link>
              )}
              {expiringSoon > 0 && (
                <Link
                  href={`${routes.documents}?status=expiring_soon`}
                  className="flex items-center gap-1.5 rounded-full hover:opacity-80"
                  aria-label={`Show ${expiringSoon} ${expiringSoon === 1 ? "document" : "documents"} expiring soon`}
                >
                  <StatusBadge status="expiring_soon" /> {expiringSoon}
                </Link>
              )}
              <span className="text-muted-foreground">
                of {documents.length} documents need attention
              </span>
            </div>
          )}

          <DocumentFilters filters={filters} people={people} />

          {filtering && (
            <p className="text-sm text-muted-foreground" role="status">
              Showing {visible.length} of {documents.length} documents
            </p>
          )}

          {visible.length > 0 ? (
            <DocumentList documents={visible} />
          ) : (
            <EmptyState
              icon={SearchX}
              title="No documents match"
              description="Try a different search, or clear the filters."
              action={
                <Button asChild variant="outline">
                  <Link href={routes.documents}>Clear filters</Link>
                </Button>
              }
            />
          )}
        </>
      )}
    </>
  );
}
