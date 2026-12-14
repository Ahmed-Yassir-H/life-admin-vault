import {
  CalendarClock,
  CircleAlert,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { SavedToast } from "@/components/saved-toast";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

const SAVED_MESSAGES = {
  household_deleted: "Household deleted.",
  left: "You left the household.",
};

const overview = [
  { label: "Expiring soon", value: "0", icon: CalendarClock },
  { label: "Expired", value: "0", icon: CircleAlert },
  { label: "Monthly subscriptions", value: "£0.00", icon: CreditCard },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const firstName = user.fullName?.split(" ")[0];

  return (
    <>
      <SavedToast messages={SAVED_MESSAGES} />
      <PageHeader
        title={firstName ? `Hello, ${firstName}` : "Hello"}
        description="Here is what needs your attention."
      />

      <section
        aria-label="Overview"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {overview.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription className="flex items-center gap-2">
                <Icon className="size-4" aria-hidden /> {label}
              </CardDescription>
              <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </section>

      <EmptyState
        icon={ShieldCheck}
        title="Your vault is ready"
        description="Once you add documents and subscriptions, your next 90 days will show up here."
      />
    </>
  );
}
