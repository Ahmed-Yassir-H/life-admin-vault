import { z } from "zod";

import { text } from "@/lib/validation";

/** Choices shown as toggles. The database allows 1 to 6 values of 0..365. */
export const DOCUMENT_OFFSET_CHOICES = [
  180, 90, 60, 30, 14, 7, 3, 1, 0,
] as const;
export const SUBSCRIPTION_OFFSET_CHOICES = [14, 7, 3, 1, 0] as const;
export const MAX_OFFSETS = 6;

export function isTimeZone(value: string): boolean {
  if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const profileSchema = z.object({
  fullName: text.pipe(
    z.string().min(1, "Enter your name").max(80, "Use 80 characters or fewer"),
  ),
  timezone: text.refine(isTimeZone, "Choose a time zone from the list"),
});

export type ProfileValues = z.input<typeof profileSchema>;
export type ProfileInput = z.output<typeof profileSchema>;

const offsets = (allowed: readonly number[], what: string) =>
  z
    .array(z.number().int())
    .refine(
      (list) => list.every((n) => allowed.includes(n)),
      "Choose from the list",
    )
    .refine(
      (list) => list.length >= 1,
      `Choose at least one reminder for ${what}`,
    )
    .refine((list) => list.length <= MAX_OFFSETS, `Choose up to ${MAX_OFFSETS}`)
    // Unique and largest first, so the stored order is predictable.
    .transform((list) => [...new Set(list)].sort((a, b) => b - a));

export const reminderSettingsSchema = z.object({
  emailEnabled: z.boolean(),
  documentOffsets: offsets(DOCUMENT_OFFSET_CHOICES, "documents"),
  subscriptionOffsets: offsets(SUBSCRIPTION_OFFSET_CHOICES, "subscriptions"),
});

export type ReminderSettingsValues = z.input<typeof reminderSettingsSchema>;
export type ReminderSettingsInput = z.output<typeof reminderSettingsSchema>;

/** "90 days", "1 day", "On the day". */
export function offsetLabel(days: number): string {
  if (days === 0) return "On the day";
  return `${days} ${days === 1 ? "day" : "days"}`;
}
