import "server-only";

import { statusLabel } from "@/components/status-badge";
import { DOCUMENT_TYPE_META } from "@/features/documents/constants";
import { CATEGORY_META, CYCLE_META } from "@/features/subscriptions/constants";
import type { CurrentUser } from "@/lib/auth/session";
import { buildCsv } from "@/lib/csv";
import { type IsoDate } from "@/lib/domain/dates";
import { monthlyCost } from "@/lib/domain/costs";
import { fromMinorUnits } from "@/lib/domain/money";
import { getExpiryStatus } from "@/lib/domain/status";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { createClient } from "@/lib/supabase/server";

/*
 * Every query below runs as the signed-in user, so Row Level Security
 * decides what is included: exactly what they can already see in the app,
 * nothing more. Photos are listed but not embedded (they are downloadable
 * one by one from each document).
 */

const DOCUMENT_COLUMNS = `
  id, household_id, type, title, number_last4, issuing_country, issue_date,
  expiry_date, notes, reminders_enabled, created_at, updated_at,
  person:people (display_name),
  files:document_files (side, mime_type, size_bytes, created_at)
` as const;

const SUBSCRIPTION_COLUMNS = `
  id, household_id, name, amount_minor, currency, billing_cycle,
  next_renewal_date, category, payment_method_label, is_active,
  reminders_enabled, notes, created_at, updated_at,
  person:people (display_name)
` as const;

/** Everything about the user, as one JSON document. */
export async function buildAccountExport(user: CurrentUser) {
  const supabase = await createClient();

  const [
    profile,
    settings,
    memberships,
    people,
    documents,
    subscriptions,
    log,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("email, full_name, timezone, created_at")
      .eq("id", user.id)
      .single(),
    supabase
      .from("reminder_settings")
      .select("email_enabled, document_offsets, subscription_offsets")
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("household_members")
      .select(
        "role, created_at, household:households (id, name, base_currency)",
      )
      .eq("user_id", user.id),
    fetchAll((from, to) =>
      supabase
        .from("people")
        .select("id, household_id, display_name, relationship, user_id")
        .order("id")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from("documents")
        .select(DOCUMENT_COLUMNS)
        .order("id")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from("subscriptions")
        .select(SUBSCRIPTION_COLUMNS)
        .order("id")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from("reminder_log")
        .select("subject, status, due_date, offset_days, created_at, sent_at")
        .order("id")
        .range(from, to),
    ),
  ]);

  if (profile.error || settings.error || memberships.error) {
    throw new Error("Could not read your account.");
  }

  return {
    exported_at: new Date().toISOString(),
    format: "life-admin-vault-export/1",
    profile: profile.data,
    reminder_settings: settings.data,
    households: memberships.data.map(({ household, role, created_at }) => ({
      name: household?.name,
      base_currency: household?.base_currency,
      your_role: role,
      joined_at: created_at,
      people: people
        .filter((p) => p.household_id === household?.id)
        .map((p) => ({
          name: p.display_name,
          relationship: p.relationship,
          has_login: p.user_id !== null,
        })),
      documents: documents
        .filter((d) => d.household_id === household?.id)
        .map((d) => ({
          title: d.title,
          type: d.type,
          belongs_to: d.person?.display_name ?? null,
          number_last4: d.number_last4,
          issuing_country: d.issuing_country,
          issue_date: d.issue_date,
          expiry_date: d.expiry_date,
          reminders_enabled: d.reminders_enabled,
          notes: d.notes,
          photos: d.files,
          created_at: d.created_at,
          updated_at: d.updated_at,
        })),
      subscriptions: subscriptions
        .filter((s) => s.household_id === household?.id)
        .map((s) => ({
          name: s.name,
          amount: fromMinorUnits(s.amount_minor, s.currency),
          currency: s.currency,
          billing_cycle: s.billing_cycle,
          next_renewal_date: s.next_renewal_date,
          category: s.category,
          for: s.person?.display_name ?? null,
          payment_method_label: s.payment_method_label,
          is_active: s.is_active,
          reminders_enabled: s.reminders_enabled,
          notes: s.notes,
          created_at: s.created_at,
          updated_at: s.updated_at,
        })),
    })),
    reminder_history: log,
  };
}

export async function documentsCsv(householdId: string, today: IsoDate) {
  const supabase = await createClient();
  const rows = await fetchAll((from, to) =>
    supabase
      .from("documents")
      .select(DOCUMENT_COLUMNS)
      .eq("household_id", householdId)
      .order("expiry_date", { nullsFirst: false })
      .order("id")
      .range(from, to),
  );

  return buildCsv([
    [
      "Name",
      "Type",
      "Belongs to",
      "Number (last 4)",
      "Issuing country",
      "Issue date",
      "Expiry date",
      "Status",
      "Reminders",
      "Photos",
      "Notes",
    ],
    ...rows.map((d) => [
      d.title,
      DOCUMENT_TYPE_META[d.type].label,
      d.person?.display_name,
      d.number_last4,
      d.issuing_country,
      d.issue_date,
      d.expiry_date,
      statusLabel(getExpiryStatus(d.expiry_date, today).status),
      d.reminders_enabled,
      d.files.length,
      d.notes,
    ]),
  ]);
}

export async function subscriptionsCsv(householdId: string) {
  const supabase = await createClient();
  const rows = await fetchAll((from, to) =>
    supabase
      .from("subscriptions")
      .select(SUBSCRIPTION_COLUMNS)
      .eq("household_id", householdId)
      .order("name")
      .order("id")
      .range(from, to),
  );

  return buildCsv([
    [
      "Name",
      "Category",
      "For",
      "Amount",
      "Currency",
      "Billing",
      "Cost per month",
      "Next payment",
      "Status",
      "Payment method",
      "Notes",
    ],
    ...rows.map((s) => [
      s.name,
      CATEGORY_META[s.category].label,
      s.person?.display_name,
      fromMinorUnits(s.amount_minor, s.currency),
      s.currency,
      CYCLE_META[s.billing_cycle].label,
      fromMinorUnits(
        Math.round(monthlyCost(s.amount_minor, s.billing_cycle)),
        s.currency,
      ),
      s.next_renewal_date,
      s.is_active ? "Active" : "Paused",
      s.payment_method_label,
      s.notes,
    ]),
  ]);
}
