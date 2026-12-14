"use client";

import { Loader2, PlayCircle } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { startDemo } from "../actions";

/** Signs in to the shared demo account. Shown only when the demo is set up. */
export function DemoButton({
  variant = "outline",
  size,
  className,
  children = "Try the demo",
}: {
  variant?: "outline" | "secondary" | "ghost" | "default";
  size?: "default" | "lg";
  className?: string;
  children?: React.ReactNode;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          // On success the action redirects, so a result means it failed.
          const result = await startDemo();
          if (result && !result.ok) toast.error(result.error);
        })
      }
    >
      {isPending ? (
        <Loader2 className="animate-spin" aria-hidden />
      ) : (
        <PlayCircle aria-hidden />
      )}
      {isPending ? "Opening the demo…" : children}
    </Button>
  );
}
