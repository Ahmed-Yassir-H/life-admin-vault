import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { DocumentForm } from "@/features/documents/components/document-form";
import { getDocument, listPeople } from "@/features/documents/queries";
import { documentIdSchema } from "@/features/documents/schema";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Edit document" };

export default async function EditDocumentPage({
  params,
}: PageProps<"/documents/[id]/edit">) {
  const { id } = await params;
  if (!documentIdSchema.safeParse(id).success) notFound();

  const household = await getActiveHousehold();
  const detailHref = `${routes.documents}/${id}`;
  if (!canEdit(household.role)) redirect(detailHref);

  const [document, people] = await Promise.all([
    getDocument(household.id, id),
    listPeople(household.id),
  ]);
  if (!document) notFound();

  return (
    <>
      <PageHeader title="Edit document" description={document.title} />
      <DocumentForm
        people={people}
        documentId={document.id}
        householdId={household.id}
        today={household.today}
        cancelHref={detailHref}
        defaultValues={{
          personId: document.person_id,
          type: document.type,
          title: document.title,
          documentNumber: document.number_last4 ?? "",
          issuingCountry: document.issuing_country ?? "",
          issueDate: document.issue_date ?? "",
          expiryDate: document.expiry_date ?? "",
          notes: document.notes ?? "",
          remindersEnabled: document.reminders_enabled,
        }}
      />
    </>
  );
}
