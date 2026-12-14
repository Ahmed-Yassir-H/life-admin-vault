"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CurrencyCombobox } from "@/components/forms/currency-combobox";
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
import { COMMON_CURRENCIES } from "@/features/subscriptions/constants";
import { applyFieldErrors } from "@/lib/forms";

import { createHousehold, updateHouseholdSettings } from "../actions";
import {
  type HouseholdSettingsInput,
  type HouseholdSettingsValues,
  householdSettingsSchema,
} from "../schema";

/** Used to create a household, and to rename it / change its currency. */
export function HouseholdForm({
  mode,
  defaultValues,
  disabled,
}: {
  mode: "create" | "edit";
  defaultValues: HouseholdSettingsValues;
  disabled?: boolean;
}) {
  const [formError, setFormError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<HouseholdSettingsValues, unknown, HouseholdSettingsInput>({
    resolver: zodResolver(householdSettingsSchema),
    defaultValues,
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createHousehold(values)
          : await updateHouseholdSettings(values);
      if (!result) return;
      if (result.ok) {
        toast.success(result.message ?? "Saved");
      } else {
        setFormError(result.error);
        applyFieldErrors(setError, result.fieldErrors);
      }
    });
  });

  const id = mode === "create" ? "new-household" : "household";

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormAlert message={formError} />
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor={`${id}-name`}>Household name</FieldLabel>
          <Input
            id={`${id}-name`}
            placeholder="e.g. The Taylors"
            disabled={disabled}
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>
        <Field data-invalid={!!errors.baseCurrency}>
          <FieldLabel htmlFor={`${id}-currency`}>Main currency</FieldLabel>
          <Controller
            control={control}
            name="baseCurrency"
            render={({ field }) =>
              disabled ? (
                <Input
                  id={`${id}-currency`}
                  value={field.value ?? ""}
                  disabled
                />
              ) : (
                <CurrencyCombobox
                  id={`${id}-currency`}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  common={COMMON_CURRENCIES}
                  invalid={!!errors.baseCurrency}
                />
              )
            }
          />
          <FieldDescription>
            Used for totals and as the default for new subscriptions.
          </FieldDescription>
          <FieldError errors={[errors.baseCurrency]} />
        </Field>
        {!disabled && (
          <Button
            type="submit"
            className="w-fit"
            disabled={isPending || (mode === "edit" && !isDirty)}
          >
            {isPending && <Loader2 className="animate-spin" aria-hidden />}
            {mode === "create" ? "Create household" : "Save changes"}
          </Button>
        )}
      </FieldGroup>
    </form>
  );
}
