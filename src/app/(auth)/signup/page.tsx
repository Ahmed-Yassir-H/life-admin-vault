import type { Metadata } from "next";

import { AuthHeading } from "@/features/auth/components/auth-heading";
import { SignUpForm } from "@/features/auth/components/signup-form";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({
  searchParams,
}: PageProps<"/signup">) {
  const { next } = await searchParams;
  return (
    <>
      <AuthHeading
        title="Create your vault"
        description="Free, private, and takes under a minute."
      />
      <SignUpForm next={typeof next === "string" ? next : undefined} />
    </>
  );
}
