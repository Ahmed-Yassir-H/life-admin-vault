import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthHeading } from "@/features/auth/components/auth-heading";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { getCurrentUser } from "@/lib/auth/session";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Choose a new password" };

/**
 * Reached from the reset email: /auth/confirm verifies the link and signs the
 * user in with a short recovery session, then sends them here.
 */
export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect(`${routes.login}?error=link_invalid`);

  return (
    <>
      <AuthHeading
        title="Choose a new password"
        description={`For ${user.email}`}
      />
      <ResetPasswordForm />
    </>
  );
}
