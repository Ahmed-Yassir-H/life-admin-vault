"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Shows a toast after a Server Action redirects with ?saved=<key>, then
 * removes the parameter so a refresh does not show it again.
 */
export function SavedToast({ messages }: { messages: Record<string, string> }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const saved = searchParams.get("saved");

  useEffect(() => {
    if (!saved) return;
    const message = messages[saved];
    // A fixed id stops a duplicate toast when React runs effects twice in dev.
    if (message) toast.success(message, { id: `saved-${saved}` });
    router.replace(pathname, { scroll: false });
  }, [saved, messages, pathname, router]);

  return null;
}
