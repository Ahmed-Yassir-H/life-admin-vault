"use client";

import { Camera, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ScanSuggestions } from "@/features/ocr/scan-suggestions";
import { useExpiryScan } from "@/features/ocr/use-expiry-scan";
import type { IsoDate } from "@/lib/domain/dates";
import type { FileSide } from "@/types/db";

import { setDocumentExpiry } from "../actions";
import { SIDE_LABELS } from "./constants";
import { PhotoError } from "./prepare-photo";
import { uploadDocumentPhoto } from "./upload-photo";
import { usePhotoPicker } from "./use-photo-picker";

export function PhotoUploader({
  householdId,
  documentId,
  today,
  defaultSide,
}: {
  householdId: string;
  documentId: string;
  today: IsoDate;
  defaultSide: FileSide;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const ids = { side: useId(), scan: useId() };
  const [side, setSide] = useState<FileSide>(defaultSide);
  const [scanAfterUpload, setScanAfterUpload] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, startSaving] = useTransition();
  const picker = usePhotoPicker();
  const { state, scan, reset } = useExpiryScan(today);

  async function onFileChosen(file: File | undefined) {
    reset();
    const prepared = await picker.pick(file);
    if (inputRef.current) inputRef.current.value = "";
    if (!prepared) return;

    setIsUploading(true);
    try {
      await uploadDocumentPhoto({
        householdId,
        documentId,
        file: prepared.file,
        extension: prepared.extension,
        side,
      });
      toast.success(`${SIDE_LABELS[side]} photo added`);
      picker.clear();
      router.refresh();
      if (scanAfterUpload) void scan(prepared.file);
    } catch (error) {
      toast.error(
        error instanceof PhotoError ? error.message : "The upload failed.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  function applyDate(date: IsoDate) {
    startSaving(async () => {
      const result = await setDocumentExpiry({ documentId, expiryDate: date });
      if (result.ok) {
        toast.success(result.message ?? "Expiry date updated");
        reset();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const busy = picker.isPreparing || isUploading;

  return (
    <div className="flex flex-col gap-4 border-t pt-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={ids.side}>Side</Label>
          <Select value={side} onValueChange={(v) => setSide(v as FileSide)}>
            <SelectTrigger id={ids.side} className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SIDE_LABELS) as FileSide[]).map((value) => (
                <SelectItem key={value} value={value}>
                  {SIDE_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
        <Button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {busy ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <Camera aria-hidden />
          )}
          {picker.isPreparing
            ? "Preparing…"
            : isUploading
              ? "Uploading…"
              : "Add photo"}
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Switch
          id={ids.scan}
          checked={scanAfterUpload}
          onCheckedChange={setScanAfterUpload}
        />
        <Label htmlFor={ids.scan} className="font-normal">
          Scan the photo for an expiry date
        </Label>
      </div>

      {picker.error && (
        <p className="text-sm text-destructive" role="alert">
          {picker.error}
        </p>
      )}

      <ScanSuggestions
        state={state}
        onPick={applyDate}
        onDismiss={reset}
        pickLabel={isSaving ? "Saving…" : "Set as expiry"}
      />
    </div>
  );
}
