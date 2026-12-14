"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, LocateFixed } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/forms/form-alert";
import {
  type ComboGroup,
  SearchCombobox,
} from "@/components/forms/search-combobox";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { applyFieldErrors } from "@/lib/forms";
import { routes } from "@/lib/routes";

import { updateProfile } from "../actions";
import {
  type ProfileInput,
  type ProfileValues,
  profileSchema,
} from "../schema";

export function ProfileForm({
  email,
  defaultValues,
}: {
  email: string;
  defaultValues: ProfileValues;
}) {
  const [formError, setFormError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProfileValues, unknown, ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues,
  });

  // ~400 IANA zones, searchable ("london", "dubai", "khartoum").
  const zones = useMemo<ComboGroup[]>(
    () => [
      {
        options: Intl.supportedValuesOf("timeZone").map((zone) => ({
          value: zone,
          label: zone.replaceAll("_", " "),
        })),
      },
    ],
    [],
  );

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    startTransition(async () => {
      const result = await updateProfile(values);
      if (result.ok) toast.success(result.message ?? "Saved");
      else {
        setFormError(result.error);
        applyFieldErrors(setError, result.fieldErrors);
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormAlert message={formError} />
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" value={email} disabled readOnly />
          <FieldDescription>
            <Link
              href={routes.resetPassword}
              className="underline underline-offset-4"
            >
              Change your password
            </Link>
          </FieldDescription>
        </Field>
        <Field data-invalid={!!errors.fullName}>
          <FieldLabel htmlFor="fullName">Name</FieldLabel>
          <Input
            id="fullName"
            autoComplete="name"
            aria-invalid={!!errors.fullName}
            {...register("fullName")}
          />
          <FieldError errors={[errors.fullName]} />
        </Field>
        <Field data-invalid={!!errors.timezone}>
          <FieldLabel htmlFor="timezone">Time zone</FieldLabel>
          <Controller
            control={control}
            name="timezone"
            render={({ field }) => (
              <SearchCombobox
                id="timezone"
                value={field.value ?? ""}
                onChange={field.onChange}
                groups={zones}
                placeholder="Choose a time zone"
                searchPlaceholder="Type a city…"
                emptyText="No time zone found."
                invalid={!!errors.timezone}
              />
            )}
          />
          <FieldDescription>
            Decides when “today” starts for statuses and reminders.{" "}
            <button
              type="button"
              className="inline-flex items-center gap-1 underline underline-offset-4"
              onClick={() =>
                setValue(
                  "timezone",
                  Intl.DateTimeFormat().resolvedOptions().timeZone,
                  { shouldDirty: true, shouldValidate: true },
                )
              }
            >
              <LocateFixed className="size-3" aria-hidden />
              Use this device’s time zone
            </button>
          </FieldDescription>
          <FieldError errors={[errors.timezone]} />
        </Field>
        <Button
          type="submit"
          className="w-fit"
          disabled={isPending || !isDirty}
        >
          {isPending && <Loader2 className="animate-spin" aria-hidden />}
          Save profile
        </Button>
      </FieldGroup>
    </form>
  );
}
