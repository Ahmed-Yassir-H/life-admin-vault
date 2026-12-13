"use client";

import {
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ScanText,
  Wand2,
  X,
} from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { matchPerson } from "@/features/ocr/match-person";
import type { ScannedDetails } from "@/features/ocr/parse-document";
import { ScannedText } from "@/features/ocr/scanned-text";
import type { useExpiryScan } from "@/features/ocr/use-expiry-scan";
import { countryName } from "@/lib/data/countries";
import { formatDate, type IsoDate } from "@/lib/domain/dates";
import { cn } from "@/lib/utils";
import type { DocumentType } from "@/types/db";

import { DOCUMENT_TYPE_META } from "../constants";
import type { usePhotoPicker } from "../photos/use-photo-picker";
import type { PersonOption } from "../queries";

/* eslint-disable @next/next/no-img-element -- local blob: preview, never leaves the device */

/** Values smart scan can put into the form. Missing keys are left alone. */
export type ScanFill = Partial<{
  type: DocumentType;
  personId: string;
  title: string;
  documentNumber: string;
  issuingCountry: string;
  issueDate: IsoDate;
  expiryDate: IsoDate;
}>;

/**
 * Optional first step of "Add document": choose a photo, we read it on this
 * device and show what we found. Nothing is filled in until the user clicks
 * "Fill in the form", nothing is saved until they save the form, and the
 * photo is only uploaded on save.
 */
export function SmartScanPanel({
  picker,
  scanner,
  people,
  onApply,
}: {
  picker: ReturnType<typeof usePhotoPicker>;
  scanner: ReturnType<typeof useExpiryScan>;
  people: PersonOption[];
  /** Applies the values and returns how many fields were filled in. */
  onApply: (fill: ScanFill) => number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [appliedCount, setAppliedCount] = useState<number | null>(null);

  async function onFileChosen(file: File | undefined) {
    setAppliedCount(null);
    scanner.reset();
    const prepared = await picker.pick(file);
    if (inputRef.current) inputRef.current.value = "";
    if (prepared) void scanner.scan(prepared.file);
  }

  function rescan() {
    if (!picker.photo) return;
    setAppliedCount(null);
    void scanner.scan(picker.photo.file);
  }

  function remove() {
    picker.clear();
    scanner.reset();
    setAppliedCount(null);
  }

  const { state } = scanner;

  return (
    <section
      aria-labelledby="smart-scan-heading"
      className="flex flex-col gap-3 rounded-xl border border-dashed p-4"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <ScanText className="size-5 text-primary" aria-hidden />
        </span>
        <div className="flex flex-col gap-0.5">
          <h2 id="smart-scan-heading" className="text-sm font-medium">
            Smart scan{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Add a photo of the page with the details (for passports, the photo
            page with the two lines of &lt;&lt;&lt; at the bottom). We read it
            on this device and fill in the form for you to check. The photo is
            only uploaded when you save.
          </p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => onFileChosen(event.target.files?.[0])}
      />

      {picker.photo ? (
        <div className="flex flex-wrap items-center gap-3">
          <img
            src={picker.photo.previewUrl}
            alt="Selected document photo"
            className="h-20 w-28 rounded-md border object-cover"
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={rescan}
              disabled={state.status === "running"}
            >
              <RefreshCw aria-hidden /> Scan again
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={remove}>
              <X aria-hidden /> Remove
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() => inputRef.current?.click()}
          disabled={picker.isPreparing}
        >
          {picker.isPreparing ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <Camera aria-hidden />
          )}
          {picker.isPreparing ? "Preparing photo…" : "Choose a photo"}
        </Button>
      )}

      {picker.error && (
        <p className="text-sm text-destructive" role="alert">
          {picker.error}
        </p>
      )}

      {state.status === "running" && (
        <div className="flex flex-col gap-2" role="status" aria-live="polite">
          <p className="flex items-center gap-2 text-sm">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {state.step}
          </p>
          <Progress value={state.progress} aria-label="Scan progress" />
        </div>
      )}

      {state.status === "error" && (
        <p className="text-sm text-muted-foreground" role="status">
          {state.message}
        </p>
      )}

      {state.status === "done" &&
        (appliedCount !== null ? (
          <p className="flex items-center gap-2 text-sm" role="status">
            <CheckCircle2 className="size-4 text-primary" aria-hidden />
            Filled in {appliedCount} {appliedCount === 1 ? "field" : "fields"}.
            Check them below before saving.
          </p>
        ) : (
          <ScanResults
            key={JSON.stringify(state.details)}
            details={state.details}
            text={state.text}
            people={people}
            onApply={(fill) => setAppliedCount(onApply(fill))}
            onDismiss={scanner.reset}
          />
        ))}
    </section>
  );
}

function ScanResults({
  details,
  text,
  people,
  onApply,
  onDismiss,
}: {
  details: ScannedDetails;
  text: string;
  people: PersonOption[];
  onApply: (fill: ScanFill) => void;
  onDismiss: () => void;
}) {
  const [expiry, setExpiry] = useState<IsoDate | null>(
    details.expiryCandidates[0]?.date ?? null,
  );
  const personId = matchPerson(people, details.holderName);
  const person = people.find((p) => p.id === personId);

  const rows: { label: string; value: string }[] = [];
  if (details.type) {
    rows.push({ label: "Type", value: DOCUMENT_TYPE_META[details.type].label });
  }
  if (details.holderName) {
    const name = [details.holderName.given, details.holderName.surname]
      .filter(Boolean)
      .join(" ");
    rows.push({
      label: "Holder",
      value: person ? `${name} (matched to ${person.display_name})` : name,
    });
  }
  if (details.documentNumberLast4) {
    rows.push({
      label: "Number",
      value: `•••• ${details.documentNumberLast4}`,
    });
  }
  if (details.issuingCountry) {
    rows.push({
      label: "Country",
      value: countryName(details.issuingCountry),
    });
  }
  if (details.issueDate) {
    rows.push({ label: "Issued", value: formatDate(details.issueDate) });
  }

  const fill: ScanFill = {
    ...(details.type && { type: details.type }),
    ...(personId && { personId }),
    ...(details.suggestedTitle && { title: details.suggestedTitle }),
    ...(details.documentNumberLast4 && {
      documentNumber: details.documentNumberLast4,
    }),
    ...(details.issuingCountry && { issuingCountry: details.issuingCountry }),
    ...(details.issueDate && { issueDate: details.issueDate }),
    ...(expiry && { expiryDate: expiry }),
  };
  const nothingFound = Object.keys(fill).length === 0;

  return (
    <div
      className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-3"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">
          {nothingFound
            ? "We could not read any details from this photo. Try a sharper photo in good light, flat, with no glare, or type them in."
            : details.fromMrz
              ? "Here is what we read (checked against the machine readable code):"
              : "Here is what we read. Please check it carefully:"}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onDismiss}
          aria-label="Dismiss scan results"
        >
          <X />
        </Button>
      </div>

      {rows.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {details.expiryCandidates.length > 0 && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-sm text-muted-foreground">
            Expiry date
            {details.expiryCandidates.length > 1 && " (pick the right one)"}
          </legend>
          <div className="flex flex-wrap gap-2">
            {details.expiryCandidates.map((candidate) => (
              <Button
                key={candidate.date}
                type="button"
                size="sm"
                variant={expiry === candidate.date ? "default" : "outline"}
                aria-pressed={expiry === candidate.date}
                onClick={() => setExpiry(candidate.date)}
                className={cn(expiry !== candidate.date && "font-normal")}
              >
                {formatDate(candidate.date)}
              </Button>
            ))}
          </div>
        </fieldset>
      )}

      <ScannedText text={text} />

      {!nothingFound && (
        <Button
          type="button"
          size="sm"
          className="w-fit"
          onClick={() => onApply(fill)}
        >
          <Wand2 aria-hidden /> Fill in the form
        </Button>
      )}
    </div>
  );
}
