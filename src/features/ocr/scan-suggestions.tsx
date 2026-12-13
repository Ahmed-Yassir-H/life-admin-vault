"use client";

import { CalendarCheck, Loader2, ScanText, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDate, type IsoDate } from "@/lib/domain/dates";

import type { DateCandidate } from "./extract-dates";
import { ScannedText } from "./scanned-text";
import type { ScanState } from "./use-expiry-scan";

const SOURCE_TEXT: Record<DateCandidate["source"], string> = {
  mrz: "from the machine readable code",
  labelled: "next to an expiry label",
  text: "found in the text",
};

/**
 * Shows OCR progress and the suggested dates. Nothing is saved on its own:
 * the user picks a date (or ignores them), and still confirms by saving.
 */
export function ScanSuggestions({
  state,
  onPick,
  onDismiss,
  pickLabel = "Use",
}: {
  state: ScanState;
  onPick: (date: IsoDate) => void;
  onDismiss: () => void;
  pickLabel?: string;
}) {
  if (state.status === "idle") return null;

  if (state.status === "running") {
    return (
      <div className="flex flex-col gap-2" role="status" aria-live="polite">
        <p className="flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {state.step}
        </p>
        <Progress value={state.progress} aria-label="Scan progress" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {state.message}
      </p>
    );
  }

  return (
    <div
      className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-3"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <ScanText className="size-4 text-primary" aria-hidden />
          {state.details.expiryCandidates.length > 0
            ? "Is one of these the expiry date?"
            : "We could not find a date in this photo. Please type it in."}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onDismiss}
          aria-label="Dismiss suggestions"
        >
          <X />
        </Button>
      </div>
      {state.details.expiryCandidates.length > 0 && (
        <ul className="flex flex-col gap-2">
          {state.details.expiryCandidates.map((candidate) => (
            <li
              key={candidate.date}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <span className="text-sm">
                <span className="font-medium">
                  {formatDate(candidate.date)}
                </span>{" "}
                <span className="text-muted-foreground">
                  {SOURCE_TEXT[candidate.source]}
                </span>
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onPick(candidate.date)}
              >
                <CalendarCheck aria-hidden /> {pickLabel}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ScannedText text={state.text} />
    </div>
  );
}
