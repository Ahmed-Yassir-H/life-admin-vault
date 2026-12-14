import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Inbox,
  MinusCircle,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/domain/dates";
import type { Enums } from "@/types/database";

import type { SettingsData } from "../queries";

const STATUS = {
  sent: {
    label: "Sent",
    icon: CheckCircle2,
    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  pending: {
    label: "Sending",
    icon: Clock,
    className: "bg-muted text-muted-foreground",
  },
  failed: {
    label: "Failed",
    icon: AlertCircle,
    className: "bg-destructive/10 text-destructive",
  },
  skipped: {
    label: "Not emailed",
    icon: MinusCircle,
    className: "bg-muted text-muted-foreground",
  },
} satisfies Record<Enums<"reminder_status">, unknown>;

/**
 * The reminders the daily job created for this person, newest first.
 * Useful to check what was sent, and it shows reminders even where email
 * is not set up (the demo, or a deployment without Resend).
 */
export function Outbox({ entries }: { entries: SettingsData["outbox"] }) {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="No reminders yet"
        description="When something is about to expire or renew, the reminder appears here as well as in your inbox."
      />
    );
  }

  return (
    <ul className="flex flex-col divide-y">
      {entries.map((entry) => {
        const status = STATUS[entry.status];
        return (
          <li
            key={entry.id}
            className="flex flex-wrap items-center gap-2 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {entry.subject ?? "Reminder"}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDate(entry.created_at.slice(0, 10))} ·{" "}
                {entry.offset_days === 0
                  ? "on the day"
                  : `${entry.offset_days} day reminder`}
                {entry.status === "skipped" &&
                  entry.error &&
                  ` · ${entry.error}`}
              </p>
            </div>
            <Badge variant="secondary" className={status.className}>
              <status.icon aria-hidden /> {status.label}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}
