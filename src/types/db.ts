/**
 * Friendly aliases over the generated Supabase types.
 * Regenerate the source with `npm run db:types` after changing a migration.
 */
import type { Database, Enums, Tables } from "./database";

export type { Database };

export type Profile = Tables<"profiles">;
export type Household = Tables<"households">;
export type HouseholdMember = Tables<"household_members">;
export type Person = Tables<"people">;
export type DocumentRow = Tables<"documents">;
export type DocumentFile = Tables<"document_files">;
export type Subscription = Tables<"subscriptions">;
export type ReminderSettings = Tables<"reminder_settings">;
export type ReminderLogEntry = Tables<"reminder_log">;
export type HouseholdInvite = Tables<"household_invites">;

export type HouseholdRole = Enums<"household_role">;
export type DocumentType = Enums<"document_type">;
export type BillingCycle = Enums<"billing_cycle">;
export type SubscriptionCategory = Enums<"subscription_category">;
export type FileSide = Enums<"file_side">;
