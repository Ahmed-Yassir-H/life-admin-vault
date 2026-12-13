import {
  CircleAlert,
  CircleCheck,
  Clock,
  type LucideIcon,
  Minus,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ExpiryStatus } from "@/lib/domain/status";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<
  ExpiryStatus,
  { label: string; icon: LucideIcon; className: string }
> = {
  valid: {
    label: "Valid",
    icon: CircleCheck,
    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  expiring_soon: {
    label: "Expiring soon",
    icon: Clock,
    className: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  },
  expired: {
    label: "Expired",
    icon: CircleAlert,
    className: "bg-destructive/10 text-destructive dark:bg-destructive/20",
  },
  no_expiry: {
    label: "No expiry",
    icon: Minus,
    className: "bg-muted text-muted-foreground",
  },
};

/**
 * Colour-coded status. Colour is never the only signal: each status also has
 * its own icon and text, so it works for colour-blind users and screen readers.
 */
export function StatusBadge({
  status,
  className,
}: {
  status: ExpiryStatus;
  className?: string;
}) {
  const { label, icon: Icon, className: tone } = STATUS_STYLES[status];
  return (
    <Badge variant="secondary" className={cn(tone, className)}>
      <Icon aria-hidden />
      {label}
    </Badge>
  );
}

export function statusLabel(status: ExpiryStatus) {
  return STATUS_STYLES[status].label;
}
