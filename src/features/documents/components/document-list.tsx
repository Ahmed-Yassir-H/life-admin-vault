import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { PersonChip } from "@/components/person-chip";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, type IsoDate } from "@/lib/domain/dates";
import {
  describeExpiry,
  getExpiryStatus,
  STATUS_ORDER,
} from "@/lib/domain/status";
import { routes } from "@/lib/routes";

import { DOCUMENT_TYPE_META } from "../constants";
import type { DocumentListItem } from "../queries";

/** Adds status info and sorts so the most urgent documents come first. */
export function withStatus(documents: DocumentListItem[], today: IsoDate) {
  return documents
    .map((doc) => ({ ...doc, ...getExpiryStatus(doc.expiry_date, today) }))
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity),
    );
}

export function DocumentList({
  documents,
}: {
  documents: ReturnType<typeof withStatus>;
}) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {documents.map((doc) => {
        const { label, icon: Icon } = DOCUMENT_TYPE_META[doc.type];
        return (
          <li key={doc.id}>
            <Link
              href={`${routes.documents}/${doc.id}`}
              className="flex items-center gap-4 p-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Icon className="size-5 text-primary" aria-hidden />
              </span>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="truncate font-medium">{doc.title}</span>
                  {doc.person && (
                    <PersonChip
                      name={doc.person.display_name}
                      color={doc.person.color}
                    />
                  )}
                </div>
                <p className="truncate text-sm text-muted-foreground">
                  {label}
                  {doc.number_last4 && <> · ending {doc.number_last4}</>}
                  {doc.expiry_date && (
                    <>
                      {" · "}
                      <span className="whitespace-nowrap">
                        {formatDate(doc.expiry_date)}
                      </span>
                    </>
                  )}
                </p>
              </div>

              <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                <StatusBadge status={doc.status} />
                <span className="text-xs text-muted-foreground">
                  {describeExpiry(doc.daysLeft)}
                </span>
              </div>
              <StatusBadge status={doc.status} className="sm:hidden" />
              <ChevronRight
                className="hidden size-4 shrink-0 text-muted-foreground sm:block"
                aria-hidden
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
