import { ArrowLeft, Bell, BellOff, Camera, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/empty-state";
import { PersonChip } from "@/components/person-chip";
import { SavedToast } from "@/components/saved-toast";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DOCUMENT_TYPE_META } from "@/features/documents/constants";
import { DeleteDocumentButton } from "@/features/documents/components/delete-document-button";
import { getDocument } from "@/features/documents/queries";
import { documentIdSchema } from "@/features/documents/schema";
import { countryName } from "@/lib/data/countries";
import { formatDate } from "@/lib/domain/dates";
import { canEdit } from "@/lib/domain/roles";
import { describeExpiry, getExpiryStatus } from "@/lib/domain/status";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Document" };

const SAVED_MESSAGES = {
  created: "Document added",
  updated: "Changes saved",
};

export default async function DocumentPage({
  params,
}: PageProps<"/documents/[id]">) {
  const { id } = await params;
  if (!documentIdSchema.safeParse(id).success) notFound();

  const household = await getActiveHousehold();
  const document = await getDocument(household.id, id);
  if (!document) notFound();

  const { label, icon: Icon } = DOCUMENT_TYPE_META[document.type];
  const { status, daysLeft } = getExpiryStatus(
    document.expiry_date,
    household.today,
  );
  const editable = canEdit(household.role);

  return (
    <>
      <SavedToast messages={SAVED_MESSAGES} />

      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link href={routes.documents}>
          <ArrowLeft aria-hidden /> All documents
        </Link>
      </Button>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Icon className="size-6 text-primary" aria-hidden />
          </span>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              {document.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={status} />
              <span className="text-sm text-muted-foreground">
                {describeExpiry(daysLeft)}
              </span>
            </div>
          </div>
        </div>
        {editable && (
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href={`${routes.documents}/${document.id}/edit`}>
                <Pencil aria-hidden /> Edit
              </Link>
            </Button>
            <DeleteDocumentButton
              documentId={document.id}
              title={document.title}
            />
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Detail label="Belongs to">
                {document.person ? (
                  <PersonChip
                    name={document.person.display_name}
                    color={document.person.color}
                  />
                ) : (
                  "Unknown"
                )}
              </Detail>
              <Detail label="Type">{label}</Detail>
              <Detail label="Document number">
                {document.number_last4 ? (
                  <span className="font-mono">
                    •••• {document.number_last4}
                  </span>
                ) : (
                  "Not saved"
                )}
              </Detail>
              <Detail label="Issuing country">
                {document.issuing_country
                  ? countryName(document.issuing_country)
                  : "Not specified"}
              </Detail>
              <Detail label="Issue date">
                {document.issue_date ? formatDate(document.issue_date) : "—"}
              </Detail>
              <Detail label="Expiry date">
                {document.expiry_date
                  ? formatDate(document.expiry_date)
                  : "No expiry"}
              </Detail>
              <Detail label="Reminders">
                <span className="inline-flex items-center gap-1.5">
                  {document.reminders_enabled ? (
                    <>
                      <Bell className="size-4" aria-hidden /> On
                    </>
                  ) : (
                    <>
                      <BellOff className="size-4" aria-hidden /> Off
                    </>
                  )}
                </span>
              </Detail>
            </dl>
            {document.notes && (
              <div className="mt-6 border-t pt-4">
                <h2 className="text-sm text-muted-foreground">Notes</h2>
                <p className="mt-1 text-sm whitespace-pre-wrap">
                  {document.notes}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Photos</CardTitle>
            <CardDescription>Front and back, stored privately.</CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Camera}
              title="Photo upload is coming soon"
              description="You will be able to scan a photo and let the app read the expiry date."
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}
