import type { Metadata } from "next";

import { AuthHeading } from "@/features/auth/components/auth-heading";
import { LoginForm } from "@/features/auth/components/login-form";
import { DemoButton } from "@/features/demo/components/demo-button";
import { demoEnabled } from "@/lib/demo";

export const metadata: Metadata = { title: "Sign in" };

const errorMessages: Record<string, string> = {
  link_invalid:
    "That link is invalid or has expired. Please sign in or request a new link.",
  session_ended:
    "Your session has ended because the account no longer exists. Sign in again or create a new account.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;

  return (
    <>
      <AuthHeading
        title="Welcome back"
        description="Sign in to see what needs your attention."
      />
      <LoginForm
        next={typeof next === "string" ? next : undefined}
        initialError={
          typeof error === "string" ? errorMessages[error] : undefined
        }
      />
      {demoEnabled() && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <DemoButton className="w-full">Just looking? Try the demo</DemoButton>
          <p className="text-center text-xs text-muted-foreground">
            A shared sample household. It resets every night.
          </p>
        </div>
      )}
    </>
  );
}
