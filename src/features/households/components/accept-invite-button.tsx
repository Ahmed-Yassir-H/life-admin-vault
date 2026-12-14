"use client";

import { Loader2, UserPlus } from "lucide-react";
import { useState, useTransition } from "react";

import { FormAlert } from "@/components/forms/form-alert";
import { Button } from "@/components/ui/button";

import { acceptInvite } from "../actions";

export function AcceptInviteButton({
  token,
  householdName,
}: {
  token: string;
  householdName: string;
}) {
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3">
      <FormAlert message={error} />
      <Button
        size="lg"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            setError(undefined);
            // Success redirects to the household page.
            const result = await acceptInvite(token);
            if (result && !result.ok) setError(result.error);
          })
        }
      >
        {isPending ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <UserPlus aria-hidden />
        )}
        Join {householdName}
      </Button>
    </div>
  );
}
