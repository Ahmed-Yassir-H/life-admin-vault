import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DeleteAccountCard } from "@/features/account/components/delete-account-card";
import { YourDataCard } from "@/features/account/components/your-data-card";
import { Outbox } from "@/features/settings/components/outbox";
import { ProfileForm } from "@/features/settings/components/profile-form";
import { ReminderSettingsForm } from "@/features/settings/components/reminder-settings-form";
import { getSettingsData } from "@/features/settings/queries";
import { requireUser } from "@/lib/auth/session";
import { getActiveHousehold } from "@/lib/household";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [{ profile, settings, outbox }, user, household] = await Promise.all([
    getSettingsData(),
    requireUser(),
    getActiveHousehold(),
  ]);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your profile, reminders and data."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Reminders</CardTitle>
              <CardDescription>
                Checked once a day. Each reminder is sent once per expiry or
                renewal date.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ReminderSettingsForm
                defaultValues={{
                  emailEnabled: settings.email_enabled,
                  documentOffsets: settings.document_offsets,
                  subscriptionOffsets: settings.subscription_offsets,
                }}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Recent reminders</CardTitle>
              <CardDescription>
                Your last 25 reminders and whether they were emailed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Outbox entries={outbox} />
            </CardContent>
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <ProfileForm
                key={`${profile.full_name}-${profile.timezone}`}
                email={profile.email}
                defaultValues={{
                  fullName: profile.full_name ?? "",
                  timezone: profile.timezone,
                }}
              />
            </CardContent>
          </Card>
          <YourDataCard householdName={household.name} />
          <DeleteAccountCard email={profile.email} disabled={user.isDemo} />
        </div>
      </div>
    </>
  );
}
