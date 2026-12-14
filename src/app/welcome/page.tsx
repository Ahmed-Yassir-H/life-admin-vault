import { Home } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HouseholdForm } from "@/features/households/components/household-form";
import { listMyHouseholds } from "@/features/households/queries";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Create a household" };

/**
 * Shown when the user belongs to no household (they left or deleted all of
 * them). Every account gets one at sign up, so new users never see this.
 */
export default async function WelcomePage() {
  const households = await listMyHouseholds();
  if (households.length > 0) redirect(routes.dashboard);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Logo />
      <Card className="w-full max-w-md">
        <CardHeader>
          <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10">
            <Home className="size-5 text-primary" aria-hidden />
          </span>
          <CardTitle>Create a household</CardTitle>
          <CardDescription>
            You are not part of a household right now. Create one to keep your
            documents and subscriptions, or ask someone to invite you to theirs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HouseholdForm
            mode="create"
            defaultValues={{ name: "My household", baseCurrency: "GBP" }}
          />
        </CardContent>
      </Card>
    </main>
  );
}
