"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormAlert } from "@/components/forms/form-alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { applyFieldErrors } from "@/lib/forms";
import { cn } from "@/lib/utils";

import { updateReminderSettings } from "../actions";
import {
  DOCUMENT_OFFSET_CHOICES,
  MAX_OFFSETS,
  offsetLabel,
  type ReminderSettingsInput,
  type ReminderSettingsValues,
  reminderSettingsSchema,
  SUBSCRIPTION_OFFSET_CHOICES,
} from "../schema";

export function ReminderSettingsForm({
  defaultValues,
}: {
  defaultValues: ReminderSettingsValues;
}) {
  const [formError, setFormError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<ReminderSettingsValues, unknown, ReminderSettingsInput>({
    resolver: zodResolver(reminderSettingsSchema),
    defaultValues,
  });
  const emailEnabled = useWatch({ control, name: "emailEnabled" });

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    startTransition(async () => {
      const result = await updateReminderSettings(values);
      if (result.ok) {
        toast.success(result.message ?? "Saved");
        reset(values);
      } else {
        setFormError(result.error);
        applyFieldErrors(setError, result.fieldErrors);
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormAlert message={formError} />
        <Controller
          control={control}
          name="emailEnabled"
          render={({ field }) => (
            <Field orientation="horizontal">
              <Switch
                id="emailEnabled"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
              <div className="flex flex-col gap-0.5">
                <FieldLabel htmlFor="emailEnabled">Email reminders</FieldLabel>
                <FieldDescription>
                  One email a day at most, only when something is due.
                </FieldDescription>
              </div>
            </Field>
          )}
        />

        <OffsetPicker
          control={control}
          name="documentOffsets"
          label="Documents: remind me before expiry"
          choices={DOCUMENT_OFFSET_CHOICES}
          disabled={!emailEnabled}
          error={errors.documentOffsets?.message}
        />
        <OffsetPicker
          control={control}
          name="subscriptionOffsets"
          label="Subscriptions: remind me before renewal"
          choices={SUBSCRIPTION_OFFSET_CHOICES}
          disabled={!emailEnabled}
          error={errors.subscriptionOffsets?.message}
        />

        <Button
          type="submit"
          className="w-fit"
          disabled={isPending || !isDirty}
        >
          {isPending && <Loader2 className="animate-spin" aria-hidden />}
          Save reminders
        </Button>
      </FieldGroup>
    </form>
  );
}

function OffsetPicker({
  control,
  name,
  label,
  choices,
  disabled,
  error,
}: {
  control: ReturnType<
    typeof useForm<ReminderSettingsValues, unknown, ReminderSettingsInput>
  >["control"];
  name: "documentOffsets" | "subscriptionOffsets";
  label: string;
  choices: readonly number[];
  disabled: boolean;
  error?: string;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => {
        const selected = field.value ?? [];
        const toggle = (days: number) =>
          field.onChange(
            selected.includes(days)
              ? selected.filter((d) => d !== days)
              : [...selected, days],
          );
        return (
          <fieldset className="flex flex-col gap-2" disabled={disabled}>
            <legend className="mb-2 text-sm font-medium">{label}</legend>
            <div className="flex flex-wrap gap-2">
              {choices.map((days) => {
                const on = selected.includes(days);
                return (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(days)}
                    disabled={
                      disabled || (!on && selected.length >= MAX_OFFSETS)
                    }
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50",
                      on
                        ? "border-primary bg-primary/10 font-medium"
                        : "hover:bg-muted",
                    )}
                  >
                    {on && <Check className="size-3" aria-hidden />}
                    {offsetLabel(days)}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Up to {MAX_OFFSETS}. If you add something late, you get one email,
              never several at once.
            </p>
            {error && <FieldError className="text-sm">{error}</FieldError>}
          </fieldset>
        );
      }}
    />
  );
}
