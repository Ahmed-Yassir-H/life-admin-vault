"use client";

import { Loader2, LogOut } from "lucide-react";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";

/** Signs out, then brings the user back to this invite after signing in. */
export function SwitchAccountButton({ returnTo }: { returnTo: string }) {
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      size="lg"
      disabled={isPending}
      onClick={() => startTransition(() => signOut(returnTo))}
    >
      {isPending ? (
        <Loader2 className="animate-spin" aria-hidden />
      ) : (
        <LogOut aria-hidden />
      )}
      Sign out and use another account
    </Button>
  );
}
