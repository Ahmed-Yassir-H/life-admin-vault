import "server-only";

import { createHash } from "node:crypto";

import { CYCLE_META } from "@/features/subscriptions/constants";
import { DOCUMENT_TYPE_META } from "@/features/documents/constants";
import { daysBetween, type IsoDate, todayInTimeZone } from "@/lib/domain/dates";
import { formatMoney } from "@/lib/domain/money";
import { dueReminderOffset, inDays } from "@/lib/domain/reminders";
import { nextRenewal } from "@/lib/domain/renewal";
import { sendEmail } from "@/lib/email/send";
import { type ReminderItem, reminderEmail } from "@/lib/email/templates";
import { serverEnv } from "@/lib/env/server";
import { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

export type JobSummary = {
  renewalsRolledForward: number;
  usersChecked: number;
  remindersClaimed: number;
  emailsSent: number;
  emailsFailed: number;
  emailsSkipped: number;
  orphanedPhotosRemoved: number;
};

/**
 * Supabase returns at most 1,000 rows per request, so read in pages.
 * (Without this, user number 1,001 would silently never get reminders.)
 */
async function fetchAll<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const size = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw new Error("Could not read reminder data.");
    rows.push(...(data ?? []));
    if (!data || data.length < size) return rows;
  }
}

const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex").slice(0, 32);

/**
 * The daily job, run by Vercel Cron through /api/cron/reminders.
 * It uses the admin client (bypasses RLS) because it works across every
 * household; the route protects it with CRON_SECRET.
 */
export async function runDailyJob(now = new Date()): Promise<JobSummary> {
  const db = createAdminClient();
  const summary: JobSummary = {
    renewalsRolledForward: 0,
    usersChecked: 0,
    remindersClaimed: 0,
    emailsSent: 0,
    emailsFailed: 0,
    emailsSkipped: 0,
    orphanedPhotosRemoved: 0,
  };
  const todayUtc = now.toISOString().slice(0, 10);

  summary.renewalsRolledForward = await rollRenewalsForward(db, todayUtc);
  await sendDueReminders(db, now, todayUtc, summary);
  summary.orphanedPhotosRemoved = await removeOrphanedPhotos(db);

  return summary;
}

/** Subscriptions whose payment date passed move to their next payment date. */
async function rollRenewalsForward(db: Admin, todayUtc: IsoDate) {
  const overdue = await fetchAll((from, to) =>
    db
      .from("subscriptions")
      .select("id, next_renewal_date, billing_cycle")
      .lt("next_renewal_date", todayUtc)
      .range(from, to),
  );
  for (const sub of overdue) {
    await db
      .from("subscriptions")
      .update({
        next_renewal_date: nextRenewal(
          sub.next_renewal_date,
          sub.billing_cycle,
          todayUtc,
        ),
      })
      .eq("id", sub.id);
  }
  return overdue.length;
}

async function sendDueReminders(
  db: Admin,
  now: Date,
  todayUtc: IsoDate,
  summary: JobSummary,
) {
  const settings = await fetchAll((from, to) =>
    db
      .from("reminder_settings")
      .select(
        "user_id, document_offsets, subscription_offsets, profile:profiles (email, full_name, timezone)",
      )
      .eq("email_enabled", true)
      .range(from, to),
  );
  if (settings.length === 0) return;

  const [memberships, documents, subscriptions] = await Promise.all([
    fetchAll((from, to) =>
      db
        .from("household_members")
        .select("user_id, household_id")
        .range(from, to),
    ),
    // Wide window (yesterday..+1 year) covers every time zone and offset.
    fetchAll((from, to) =>
      db
        .from("documents")
        .select(
          "id, household_id, title, type, expiry_date, person:people (display_name)",
        )
        .eq("reminders_enabled", true)
        .gte("expiry_date", shift(todayUtc, -1))
        .lte("expiry_date", shift(todayUtc, 367))
        .range(from, to),
    ),
    fetchAll((from, to) =>
      db
        .from("subscriptions")
        .select(
          "id, household_id, name, amount_minor, currency, billing_cycle, next_renewal_date",
        )
        .eq("is_active", true)
        .eq("reminders_enabled", true)
        .range(from, to),
    ),
  ]);

  const householdsByUser = new Map<string, Set<string>>();
  for (const m of memberships) {
    if (!householdsByUser.has(m.user_id))
      householdsByUser.set(m.user_id, new Set());
    householdsByUser.get(m.user_id)!.add(m.household_id);
  }

  for (const setting of settings) {
    const profile = setting.profile;
    const households = householdsByUser.get(setting.user_id);
    if (!profile || !households) continue;
    summary.usersChecked++;

    let today: IsoDate;
    try {
      today = todayInTimeZone(profile.timezone, now);
    } catch {
      today = todayUtc;
    }

    type Candidate = ReminderItem & {
      household_id: string;
      document_id: string | null;
      subscription_id: string | null;
      offset_days: number;
    };
    const candidates: Candidate[] = [];

    for (const doc of documents) {
      if (!households.has(doc.household_id) || !doc.expiry_date) continue;
      const daysLeft = daysBetween(today, doc.expiry_date);
      // The database claim (below) is the real "already sent?" check, so
      // nothing is passed as alreadySent here.
      const offset = dueReminderOffset({
        daysLeft,
        offsets: setting.document_offsets,
        alreadySent: [],
      });
      if (offset === null) continue;
      candidates.push({
        kind: "document",
        title: doc.title,
        context: [DOCUMENT_TYPE_META[doc.type].label, doc.person?.display_name]
          .filter(Boolean)
          .join(" · "),
        dueDate: doc.expiry_date,
        daysLeft,
        household_id: doc.household_id,
        document_id: doc.id,
        subscription_id: null,
        offset_days: offset,
      });
    }

    for (const sub of subscriptions) {
      if (!households.has(sub.household_id)) continue;
      const renewsOn = nextRenewal(
        sub.next_renewal_date,
        sub.billing_cycle,
        today,
      );
      const daysLeft = daysBetween(today, renewsOn);
      const offset = dueReminderOffset({
        daysLeft,
        offsets: setting.subscription_offsets,
        alreadySent: [],
      });
      if (offset === null) continue;
      candidates.push({
        kind: "subscription",
        title: sub.name,
        context: `${formatMoney(sub.amount_minor, sub.currency)} a ${CYCLE_META[sub.billing_cycle].per}`,
        dueDate: renewsOn,
        daysLeft,
        household_id: sub.household_id,
        document_id: null,
        subscription_id: sub.id,
        offset_days: offset,
      });
    }

    if (candidates.length === 0) continue;

    // 1. CLAIM. Only reminders not sent before come back.
    const { data: claimed, error: claimError } = await db.rpc(
      "claim_reminders",
      {
        p_items: candidates.map((c) => ({
          user_id: setting.user_id,
          household_id: c.household_id,
          document_id: c.document_id,
          subscription_id: c.subscription_id,
          due_date: c.dueDate,
          offset_days: c.offset_days,
          subject: `${c.title} ${c.kind === "document" ? "expires" : "renews"} ${inDays(c.daysLeft)}`,
        })),
      },
    );
    if (claimError || !claimed?.length) continue;
    summary.remindersClaimed += claimed.length;

    const claimedIds = claimed.map((row) => row.id);
    const items = candidates.filter((c) =>
      claimed.some(
        (row) =>
          row.due_date === c.dueDate &&
          row.offset_days === c.offset_days &&
          row.document_id === c.document_id &&
          row.subscription_id === c.subscription_id,
      ),
    );

    // 2. SEND one email listing everything due today.
    const isDemo =
      !!serverEnv.DEMO_EMAIL &&
      profile.email.toLowerCase() === serverEnv.DEMO_EMAIL.toLowerCase();
    const email = reminderEmail({
      userId: setting.user_id,
      firstName: profile.full_name?.split(" ")[0] ?? null,
      items,
    });
    const result = isDemo
      ? ({
          status: "skipped",
          reason: "Demo account: emails are never sent.",
        } as const)
      : await sendEmail({
          to: profile.email,
          ...email,
          idempotencyKey: `reminders-${hash(claimedIds.sort().join(","))}`,
        });

    // 3. RECORD the outcome.
    if (result.status === "sent") {
      summary.emailsSent++;
      await db
        .from("reminder_log")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          provider_message_id: result.id,
        })
        .in("id", claimedIds);
    } else if (result.status === "skipped") {
      summary.emailsSkipped++;
      await db
        .from("reminder_log")
        .update({ status: "skipped", error: result.reason })
        .in("id", claimedIds);
    } else {
      summary.emailsFailed++;
      console.error("[reminders] send failed", { user: setting.user_id });
      await db
        .from("reminder_log")
        .update({ status: "failed", error: result.error })
        .in("id", claimedIds);
    }
  }
}

/** Uploads the browser never confirmed (see document photos). */
async function removeOrphanedPhotos(db: Admin) {
  const { data } = await db.rpc("orphaned_photo_paths");
  const paths = (data ?? []) as string[];
  if (paths.length === 0) return 0;
  const { error } = await db.storage.from("document-files").remove(paths);
  return error ? 0 : paths.length;
}

function shift(date: IsoDate, days: number): IsoDate {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
