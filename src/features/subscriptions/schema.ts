import { z } from "zod";

import { isIsoDate } from "@/lib/domain/dates";
import { isCurrencyCode, toMinorUnits } from "@/lib/domain/money";
import { optionalId, optionalText, text } from "@/lib/validation";

import { BILLING_CYCLES, SUBSCRIPTION_CATEGORIES } from "./constants";

/** About £1,000,000: also the database limit (amount_minor <= 100000000). */
const MAX_MINOR = 100_000_000;

/**
 * A payment method is a LABEL such as "Visa ending 1234" or "PayPal".
 * Anything with 5 or more digits in a row (spaces and dashes ignored) looks
 * like a card or account number, which this app must never store.
 */
export function looksLikeCardNumber(value: string): boolean {
  return /\d{5,}/.test(value.replace(/[\s-]/g, ""));
}

export const subscriptionSchema = z
  .object({
    name: text.pipe(
      z
        .string()
        .min(1, "Enter a name, such as Netflix")
        .max(80, "Use 80 characters or fewer"),
    ),
    // Kept as the typed string; the server converts it to minor units for the
    // chosen currency. (A float here would turn 0.29 into 0.28999...)
    amount: text.pipe(z.string().min(1, "Enter the amount")),
    currency: text
      .transform((v) => v.toUpperCase())
      .refine(isCurrencyCode, "Choose a currency"),
    billingCycle: z.enum(BILLING_CYCLES, "Choose how often you pay"),
    nextRenewalDate: text.refine(isIsoDate, "Enter the next payment date"),
    category: z.enum(SUBSCRIPTION_CATEGORIES, "Choose a category"),
    personId: optionalId,
    paymentMethodLabel: optionalText(40, "Use 40 characters or fewer").refine(
      (v) => !v || !looksLikeCardNumber(v),
      "Only a label like “Visa ending 1234”. Never enter a full card number.",
    ),
    isActive: z.boolean(),
    remindersEnabled: z.boolean(),
    notes: optionalText(1000, "Use 1000 characters or fewer"),
  })
  .superRefine((value, ctx) => {
    if (!isCurrencyCode(value.currency)) return;
    const minor = toMinorUnits(value.amount, value.currency);
    if (minor === null) {
      ctx.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Enter an amount like 9.99",
      });
    } else if (minor > MAX_MINOR) {
      ctx.addIssue({
        code: "custom",
        path: ["amount"],
        message: "That amount is too large",
      });
    }
  });

export type SubscriptionFormValues = z.input<typeof subscriptionSchema>;
export type SubscriptionInput = z.output<typeof subscriptionSchema>;

export const subscriptionIdSchema = z.uuid();
