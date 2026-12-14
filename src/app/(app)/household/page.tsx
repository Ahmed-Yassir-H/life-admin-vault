import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { SavedToast } from "@/components/saved-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DangerZone } from "@/features/households/components/danger-zone";
import { DependentsCard } from "@/features/households/components/dependents-card";
import { HouseholdForm } from "@/features/households/components/household-form";
import { InvitesCard } from "@/features/households/components/invites-card";
import { MembersCard } from "@/features/households/components/members-card";
import { getHouseholdOverview } from "@/features/households/queries";
import { requireUser } from "@/lib/auth/session";
import { canEdit, canManage, ROLE_LABELS } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";

export const metadata: Metadata = { title: "Household" };

const SAVED_MESSAGES = {
  created: "Household created. You are its owner.",
  joined: "Welcome! You have joined the household.",
};

export default async function HouseholdPage() {
  const [user, household] = await Promise.all([
    requireUser(),
    getActiveHousehold(),
  ]);
  const overview = await getHouseholdOverview(household.id);
  const manager = canManage(household.role);

  return (
    <>
      <SavedToast messages={SAVED_MESSAGES} />
      <PageHeader
        title={household.name}
        description={`You are ${household.role === "owner" ? "the owner" : `a${household.role === "admin" ? "n" : ""} ${ROLE_LABELS[household.role].toLowerCase()}`} of this household.`}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <MembersCard
            members={overview.members}
            myRole={household.role}
            myUserId={household.userId}
          />
          {manager &&
            (user.isDemo ? (
              <Card>
                <CardHeader>
                  <CardTitle>Invite someone</CardTitle>
                  <CardDescription>
                    Invites are turned off in the shared demo, because they send
                    email. In your own vault you can invite people with the role
                    you choose: admin, member or viewer.
                  </CardDescription>
                </CardHeader>
              </Card>
            ) : (
              <InvitesCard invites={overview.invites} myRole={household.role} />
            ))}
        </div>
        <div className="flex flex-col gap-6">
          <DependentsCard
            dependents={overview.dependents}
            canEdit={canEdit(household.role)}
            canDelete={manager}
          />
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
              <CardDescription>
                {manager
                  ? "Name and main currency of this household."
                  : "Only admins and the owner can change these."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <HouseholdForm
                // Remount after saving so the form shows the stored values.
                key={`${household.name}-${household.baseCurrency}`}
                mode="edit"
                disabled={!manager}
                defaultValues={{
                  name: household.name,
                  baseCurrency: household.baseCurrency,
                }}
              />
            </CardContent>
          </Card>
          {household.role === "owner" && !user.isDemo && (
            <DangerZone householdName={household.name} />
          )}
        </div>
      </div>
    </>
  );
}
