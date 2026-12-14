"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { applyFieldErrors } from "@/lib/forms";

import { createSubscription, updateSubscription } from "../actions";
import {
  BILLING_CYCLES,
  CATEGORY_META,
  COMMON_CURRENCIES,
  CYCLE_META,
  SUBSCRIPTION_CATEGORIES,
} from "../constants";
import {
  type SubscriptionFormValues,
  type SubscriptionInput,
  subscriptionSchema,
} from "../schema";

const NOBODY = "household";

const optional = (
  <span className="font-normal text-muted-foreground">(optional)</span>
);

export function SubscriptionForm({
  people,
  defaultValues,
  subscriptionId,
  baseCurrency,
}: {
  people: { id: string; display_name: string }[];
  defaultValues: SubscriptionFormValues;
  subscriptionId?: string;
  baseCurrency: string;
}) {
  const [formError, setFormError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const isEdit = Boolean(subscriptionId);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SubscriptionFormValues, unknown, SubscriptionInput>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues,
  });

  const commonCurrencies = [
    baseCurrency,
    ...COMMON_CURRENCIES.filter((c) => c !== baseCurrency),
  ];

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    startTransition(async () => {
      // Success redirects to the list; only failures come back.
      const result = isEdit
        ? await updateSubscription(subscriptionId, values)
        : await createSubscription(values);
      if (result && !result.ok) {
        setFormError(result.error);
        applyFieldErrors(setError, result.fieldErrors);
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl">
      <FieldGroup>
        <FormAlert message={formError} />

        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input
            id="name"
            placeholder="e.g. Netflix"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.amount}>
            <FieldLabel htmlFor="amount">Amount</FieldLabel>
            <Input
              id="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="9.99"
              aria-invalid={!!errors.amount}
              {...register("amount")}
            />
            <FieldError errors={[errors.amount]} />
          </Field>

          <Field data-invalid={!!errors.currency}>
            <FieldLabel htmlFor="currency">Currency</FieldLabel>
            <Controller
              control={control}
              name="currency"
              render={({ field }) => (
                <CurrencyCombobox
                  id="currency"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  common={commonCurrencies}
                  invalid={!!errors.currency}
                />
              )}
            />
            <FieldError errors={[errors.currency]} />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.billingCycle}>
            <FieldLabel htmlFor="billingCycle">How often</FieldLabel>
            <Controller
              control={control}
              name="billingCycle"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="billingCycle" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BILLING_CYCLES.map((cycle) => (
                      <SelectItem key={cycle} value={cycle}>
                        {CYCLE_META[cycle].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[errors.billingCycle]} />
          </Field>

          <Field data-invalid={!!errors.nextRenewalDate}>
            <FieldLabel htmlFor="nextRenewalDate">Next payment</FieldLabel>
            <Input
              id="nextRenewalDate"
              type="date"
              aria-invalid={!!errors.nextRenewalDate}
              {...register("nextRenewalDate")}
            />
            <FieldError errors={[errors.nextRenewalDate]} />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.category}>
            <FieldLabel htmlFor="category">Category</FieldLabel>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBSCRIPTION_CATEGORIES.map((category) => {
                      const { label, icon: Icon } = CATEGORY_META[category];
                      return (
                        <SelectItem key={category} value={category}>
                          <Icon aria-hidden /> {label}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[errors.category]} />
          </Field>

          <Field data-invalid={!!errors.personId}>
            <FieldLabel htmlFor="personId">For {optional}</FieldLabel>
            <Controller
              control={control}
              name="personId"
              render={({ field }) => (
                <Select
                  value={field.value || NOBODY}
                  onValueChange={(v) => field.onChange(v === NOBODY ? "" : v)}
                >
                  <SelectTrigger id="personId" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NOBODY}>The whole household</SelectItem>
                    {people.map((person) => (
                      <SelectItem key={person.id} value={person.id}>
                        {person.display_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[errors.personId]} />
          </Field>
        </div>

        <Field data-invalid={!!errors.paymentMethodLabel}>
          <FieldLabel htmlFor="paymentMethodLabel">
            Paid with {optional}
          </FieldLabel>
          <Input
            id="paymentMethodLabel"
            placeholder="e.g. Visa ending 1234, PayPal"
            autoComplete="off"
            aria-invalid={!!errors.paymentMethodLabel}
            aria-describedby="paymentMethodLabel-hint"
            {...register("paymentMethodLabel")}
          />
          <FieldDescription id="paymentMethodLabel-hint">
            A label to recognise it by. Never enter a full card number.
          </FieldDescription>
          <FieldError errors={[errors.paymentMethodLabel]} />
        </Field>

        <Field data-invalid={!!errors.notes}>
          <FieldLabel htmlFor="notes">Notes {optional}</FieldLabel>
          <Textarea
            id="notes"
            rows={2}
            placeholder="Cancellation steps, account email, price rise date…"
            aria-invalid={!!errors.notes}
            {...register("notes")}
          />
          <FieldError errors={[errors.notes]} />
        </Field>

        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <Field orientation="horizontal">
              <Switch
                id="isActive"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
              <div className="flex flex-col gap-0.5">
                <FieldLabel htmlFor="isActive">
                  Still paying for this
                </FieldLabel>
                <FieldDescription>
                  Turn off for paused or cancelled subscriptions. They stay in
                  the list but are left out of the totals.
                </FieldDescription>
              </div>
            </Field>
          )}
        />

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
                  Email me before it renews
                </FieldLabel>
                <FieldDescription>
                  Uses your reminder settings (3 days before, by default).
                </FieldDescription>
              </div>
            </Field>
          )}
        />

        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button asChild variant="outline" size="lg">
            <Link href="/subscriptions">Cancel</Link>
          </Button>
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" aria-hidden />}
            {isPending
              ? "Saving…"
              : isEdit
                ? "Save changes"
                : "Add subscription"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
