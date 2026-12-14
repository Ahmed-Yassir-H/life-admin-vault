"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/**
 * Catches unexpected errors in signed-in pages. Shows a friendly message;
 * the technical details stay in the console / server logs.
 */
export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  // Server errors arrive as Error with a digest that matches the server log.
  const digest =
    error instanceof Error && "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "")
      : "";

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-4 rounded-xl border px-6 py-16 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
        <TriangleAlert className="size-6 text-destructive" aria-hidden />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <h2 className="font-medium">Something went wrong</h2>
        <p className="text-sm text-muted-foreground">
          We could not load this page. Your data is safe. Please try again.
        </p>
        {digest && (
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            Reference: {digest}
          </p>
        )}
      </div>
      {/* retry() fetches the page again; reset() would only re-render. */}
      <Button onClick={retry} variant="outline">
        <RotateCcw aria-hidden /> Try again
      </Button>
    </div>
  );
}
