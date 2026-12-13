"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { CountryCombobox } from "@/components/forms/country-combobox";
import { FormAlert } from "@/components/forms/form-alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useExpiryScan } from "@/features/ocr/use-expiry-scan";
import type { IsoDate } from "@/lib/domain/dates";
import { applyFieldErrors } from "@/lib/forms";
import { routes } from "@/lib/routes";

import { createDocument, updateDocument } from "../actions";
import { DOCUMENT_TYPE_META, DOCUMENT_TYPES } from "../constants";
import { PhotoError } from "../photos/prepare-photo";
import { uploadDocumentPhoto } from "../photos/upload-photo";
import { usePhotoPicker } from "../photos/use-photo-picker";
import type { PersonOption } from "../queries";
import {
  type DocumentFormValues,
  type DocumentInput,
  documentSchema,
} from "../schema";
import { type ScanFill, SmartScanPanel } from "./smart-scan-panel";

type Props = {
  people: PersonOption[];
  defaultValues: DocumentFormValues;
  /** Present when editing an existing document. */
  documentId?: string;
  cancelHref: string;
  householdId: string;
  /** Today in the user's time zone, used to rank scanned dates. */
  today: IsoDate;
};

export function DocumentForm({
  people,
  defaultValues,
  documentId,
  cancelHref,
  householdId,
  today,
}: Props) {
  const router = useRouter();
  const picker = usePhotoPicker();
  const scanner = useExpiryScan(today);
  const [formError, setFormError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const isEdit = Boolean(documentId);

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<DocumentFormValues, unknown, DocumentInput>({
    resolver: zodResolver(documentSchema),
    defaultValues,
  });

  const selectedType = useWatch({ control, name: "type" });
  const titleHint = DOCUMENT_TYPE_META[selectedType]?.hint ?? "";

  // `values` has already been through the Zod schema in the browser, so the
  // document number is down to its last 4 characters at this point.
  /** Puts smart scan results into the form; the user still reviews and saves. */
  function applyScan(fill: ScanFill): number {
    const options = { shouldDirty: true, shouldValidate: true } as const;
    let count = 0;
    if (fill.type) {
      setValue("type", fill.type, options);
      count++;
    }
    if (fill.personId) {
      setValue("personId", fill.personId, options);
      count++;
    }
    // Never overwrite a name the user already typed.
    if (fill.title && !getValues("title")?.trim()) {
      setValue("title", fill.title, options);
      count++;
    }
    if (fill.documentNumber) {
      setValue("documentNumber", fill.documentNumber, options);
      count++;
    }
    if (fill.issuingCountry) {
      setValue("issuingCountry", fill.issuingCountry, options);
      count++;
    }
    if (fill.issueDate) {
      setValue("issueDate", fill.issueDate, options);
      count++;
    }
    if (fill.expiryDate) {
      setValue("expiryDate", fill.expiryDate, options);
      count++;
    }
    return count;
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    startTransition(async () => {
      if (isEdit) {
        // Success redirects to the detail page; only failures come back.
        const result = await updateDocument(documentId, values);
        if (result && !result.ok) {
          setFormError(result.error);
          applyFieldErrors(setError, result.fieldErrors);
        }
        return;
      }

      const result = await createDocument(values);
      if (!result.ok) {
        setFormError(result.error);
        applyFieldErrors(setError, result.fieldErrors);
        return;
      }

      const newId = result.data!.id;
      // The scanned photo is uploaded only now, after the user saved.
      if (picker.photo) {
        try {
          await uploadDocumentPhoto({
            householdId,
            documentId: newId,
            file: picker.photo.file,
            extension: picker.photo.extension,
            side: "front",
          });
        } catch (error) {
          toast.error(
            `The document was saved, but the photo was not: ${
              error instanceof PhotoError ? error.message : "upload failed."
            }`,
          );
        }
      }
      router.push(`${routes.documents}/${newId}?saved=created`);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl">
      <FieldGroup>
        <FormAlert message={formError} />

        {!isEdit && (
          <SmartScanPanel
            picker={picker}
            scanner={scanner}
            people={people}
            onApply={applyScan}
          />
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.type}>
            <FieldLabel htmlFor="type">Type</FieldLabel>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="type"
                    className="w-full"
                    aria-invalid={!!errors.type}
                  >
                    <SelectValue placeholder="Choose a type" />
                  </SelectTrigger>
                  <SelectContent>
                    {DOCUMENT_TYPES.map((type) => {
                      const { label, icon: Icon } = DOCUMENT_TYPE_META[type];
                      return (
                        <SelectItem key={type} value={type}>
                          <Icon aria-hidden /> {label}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[errors.type]} />
          </Field>

          <Field data-invalid={!!errors.personId}>
            <FieldLabel htmlFor="personId">Belongs to</FieldLabel>
            <Controller
              control={control}
              name="personId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="personId"
                    className="w-full"
                    aria-invalid={!!errors.personId}
                  >
                    <SelectValue placeholder="Choose a person" />
                  </SelectTrigger>
                  <SelectContent>
                    {people.map((person) => (
                      <SelectItem key={person.id} value={person.id}>
                        {person.display_name}
                        {person.relationship && (
                          <span className="text-muted-foreground">
                            {" "}
                            · {person.relationship}
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[errors.personId]} />
          </Field>
        </div>

        <Field data-invalid={!!errors.title}>
          <FieldLabel htmlFor="title">Name</FieldLabel>
          <Input
            id="title"
            placeholder={titleHint}
            aria-invalid={!!errors.title}
            {...register("title")}
          />
          <FieldError errors={[errors.title]} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.documentNumber}>
            <FieldLabel htmlFor="documentNumber">
              Document number{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              id="documentNumber"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!!errors.documentNumber}
              aria-describedby="documentNumber-hint"
              {...register("documentNumber")}
            />
            <FieldDescription id="documentNumber-hint">
              Only the last 4 characters are saved. The full number never leaves
              your device.
            </FieldDescription>
            <FieldError errors={[errors.documentNumber]} />
          </Field>

          <Field data-invalid={!!errors.issuingCountry}>
            <FieldLabel htmlFor="issuingCountry">
              Issuing country{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Controller
              control={control}
              name="issuingCountry"
              render={({ field }) => (
                <CountryCombobox
                  id="issuingCountry"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  invalid={!!errors.issuingCountry}
                />
              )}
            />
            <FieldError errors={[errors.issuingCountry]} />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.issueDate}>
            <FieldLabel htmlFor="issueDate">
              Issue date{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              id="issueDate"
              type="date"
              aria-invalid={!!errors.issueDate}
              {...register("issueDate")}
            />
            <FieldError errors={[errors.issueDate]} />
          </Field>

          <Field data-invalid={!!errors.expiryDate}>
            <FieldLabel htmlFor="expiryDate">Expiry date</FieldLabel>
            <Input
              id="expiryDate"
              type="date"
              aria-invalid={!!errors.expiryDate}
              aria-describedby="expiryDate-hint"
              {...register("expiryDate")}
            />
            <FieldDescription id="expiryDate-hint">
              Leave empty if it never expires.
            </FieldDescription>
            <FieldError errors={[errors.expiryDate]} />
          </Field>
        </div>

        <Field data-invalid={!!errors.notes}>
          <FieldLabel htmlFor="notes">
            Notes{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </FieldLabel>
          <Textarea
            id="notes"
            rows={3}
            placeholder="Where the original is kept, renewal steps, policy contact…"
            aria-invalid={!!errors.notes}
            {...register("notes")}
          />
          <FieldError errors={[errors.notes]} />
        </Field>

        <Controller
          control={control}
          name="remindersEnabled"
          render={({ field }) => (
            <Field orientation="horizontal">
              <Switch
                id="remindersEnabled"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
              <div className="flex flex-col gap-0.5">
                <FieldLabel htmlFor="remindersEnabled">
                  Email me before it expires
                </FieldLabel>
                <FieldDescription>
                  Uses your reminder settings (90, 30 and 7 days by default).
                </FieldDescription>
              </div>
            </Field>
          )}
        />

        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button asChild variant="outline" size="lg">
            <Link href={cancelHref}>Cancel</Link>
          </Button>
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" aria-hidden />}
            {isPending ? "Saving…" : isEdit ? "Save changes" : "Add document"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
