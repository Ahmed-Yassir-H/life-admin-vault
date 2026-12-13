import { Settings } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireUser();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your profile, reminder preferences and account."
      />
      <EmptyState
        icon={Settings}
        title="Settings are on the way"
        description="Reminder timing, data export and account options will live here."
      />
    </>
  );
}
