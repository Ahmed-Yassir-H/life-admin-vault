import { Info } from "lucide-react";

import { Button } from "@/components/ui/button";

import { leaveDemo } from "../actions";

/** Shown on every page while signed in to the shared demo account. */
export function DemoBanner() {
  return (
    <div
      role="note"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-primary/10 px-4 py-2 text-sm"
    >
      <Info className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="flex-1">
        <span className="font-medium">You are in the shared demo.</span>{" "}
        {/* Short on phones, where the full text fills a quarter of the screen. */}
        <span className="sm:hidden">It resets every night.</span>
        <span className="hidden sm:inline">
          Other visitors can see your changes, and everything resets every
          night. Email and photo uploads are turned off.
        </span>
      </p>
      <form action={leaveDemo}>
        <Button type="submit" size="sm">
          Create your own vault
        </Button>
      </form>
    </div>
  );
}
