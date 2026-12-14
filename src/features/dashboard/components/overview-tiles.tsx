import {
  CalendarClock,
  CalendarRange,
  CircleAlert,
  CreditCard,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type Tile = {
  label: string;
  value: string;
  hint?: string;
  href: string;
  icon: LucideIcon;
  /** Draws attention (for example when something has expired). */
  alert?: boolean;
};

/**
 * Headline numbers as stat tiles. Each tile is a link to the list behind the
 * number, already filtered (e.g. Expired -> /documents?status=expired).
 */
export function OverviewTiles({ tiles }: { tiles: Tile[] }) {
  return (
    <section
      aria-label="Overview"
      className="grid grid-cols-2 gap-4 xl:grid-cols-4"
    >
      {tiles.map((tile) => (
        <Link
          key={tile.label}
          href={tile.href}
          className="rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Card
            className={cn(
              "h-full transition-colors hover:bg-muted/50",
              tile.alert && "border-destructive/40",
            )}
          >
            <CardHeader>
              <CardDescription className="flex items-center gap-2">
                <tile.icon
                  className={cn("size-4", tile.alert && "text-destructive")}
                  aria-hidden
                />
                {tile.label}
              </CardDescription>
              <CardTitle className="text-2xl break-all tabular-nums sm:text-3xl">
                {tile.value}
              </CardTitle>
              {tile.hint && (
                <p className="text-sm text-muted-foreground">{tile.hint}</p>
              )}
            </CardHeader>
          </Card>
        </Link>
      ))}
    </section>
  );
}

export const TILE_ICONS = {
  expired: CircleAlert,
  soon: CalendarClock,
  money: CreditCard,
  upcoming: CalendarRange,
};
