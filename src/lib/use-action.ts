"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "./action-result";

/**
 * Runs a Server Action from a button: shows a pending state, a toast with the
 * result, and refreshes the page data on success.
 */
export function useAction() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function run<T>(
    action: () => Promise<ActionResult<T>>,
    { onSuccess }: { onSuccess?: (result: ActionResult<T>) => void } = {},
  ) {
    startTransition(async () => {
      const result = await action();
      // Actions that redirect never return here.
      if (!result) return;
      if (result.ok) {
        if (result.message) toast.success(result.message);
        onSuccess?.(result);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return { run, isPending };
}
