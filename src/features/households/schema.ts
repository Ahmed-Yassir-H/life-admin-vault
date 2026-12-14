import { z } from "zod";

import { emailSchema } from "@/features/auth/schema";
import { isCurrencyCode } from "@/lib/domain/money";
import { optionalText, text } from "@/lib/validation";

export const PERSON_COLORS = [
  "indigo",
  "emerald",
  "amber",
  "rose",
  "sky",
  "violet",
  "orange",
  "teal",
] as const;

/** Roles that can be given by invite or role change. Ownership is transferred. */
export const ASSIGNABLE_ROLES = ["admin", "member", "viewer"] as const;

const householdName = text.pipe(
  z
    .string()
    .min(1, "Give the household a name")
    .max(60, "Use 60 characters or fewer"),
);

const currency = text
  .transform((v) => v.toUpperCase())
  .refine(isCurrencyCode, "Choose a currency");

export const householdSettingsSchema = z.object({
  name: householdName,
  baseCurrency: currency,
});

export type HouseholdSettingsValues = z.input<typeof householdSettingsSchema>;
export type HouseholdSettingsInput = z.output<typeof householdSettingsSchema>;

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(ASSIGNABLE_ROLES, "Choose a role"),
});

export type InviteValues = z.input<typeof inviteSchema>;
export type InviteInput = z.output<typeof inviteSchema>;

export const dependentSchema = z.object({
  displayName: text.pipe(
    z.string().min(1, "Enter a name").max(60, "Use 60 characters or fewer"),
  ),
  relationship: optionalText(40, "Use 40 characters or fewer"),
  color: z.enum(PERSON_COLORS),
});

export type DependentValues = z.input<typeof dependentSchema>;
export type DependentInput = z.output<typeof dependentSchema>;

export const roleChangeSchema = z.object({
  userId: z.uuid(),
  role: z.enum(ASSIGNABLE_ROLES),
});

/** Secret part of an invite link: 32 random bytes, base64url (43 chars). */
export const inviteTokenSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{32,128}$/, "That invite link is not valid.");
