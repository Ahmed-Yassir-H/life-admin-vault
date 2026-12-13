import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { DocumentForm } from "@/features/documents/components/document-form";
import { listPeople } from "@/features/documents/queries";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Add document" };

export default async function NewDocumentPage() {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) redirect(routes.documents);

  const people = await listPeople(household.id);
  // Pre-select the signed-in user.
  const me = people.find((p) => p.user_id === household.userId) ?? people[0];

  return (
    <>
      <PageHeader
        title="Add document"
        description="Add the details now. You can attach photos afterwards."
      />
      <DocumentForm
        people={people}
        householdId={household.id}
        today={household.today}
        cancelHref={routes.documents}
        defaultValues={{
          personId: me?.id ?? "",
          type: "passport",
          title: "",
          documentNumber: "",
          issuingCountry: "",
          issueDate: "",
          expiryDate: "",
          notes: "",
          remindersEnabled: true,
        }}
      />
    </>
  );
}
