import "server-only";

import { publicEnv } from "@/lib/env/public";
import { formatDate, type IsoDate } from "@/lib/domain/dates";
import { inDays } from "@/lib/domain/reminders";

import { escapeHtml, renderEmail } from "./html";
import { unsubscribeLinks } from "./unsubscribe";

export type ReminderItem = {
  kind: "document" | "subscription";
  title: string;
  /** "Passport · Sam" or "£10.99 a month" */
  context: string;
  dueDate: IsoDate;
  daysLeft: number;
};

function describe(item: ReminderItem) {
  const verb = item.kind === "document" ? "Expires" : "Renews";
  return `${verb} ${inDays(item.daysLeft)} (${formatDate(item.dueDate)}) · ${item.context}`;
}

export function reminderSubject(items: ReminderItem[]): string {
  if (items.length === 1) {
    const [item] = items as [ReminderItem];
    const verb = item.kind === "document" ? "expires" : "renews";
    return `${item.title} ${verb} ${inDays(item.daysLeft)}`;
  }
  return `${items.length} things need your attention soon`;
}

/** One email per person per day, listing everything due. */
export function reminderEmail({
  userId,
  firstName,
  items,
}: {
  userId: string;
  firstName: string | null;
  items: ReminderItem[];
}) {
  const links = unsubscribeLinks(userId);
  const settingsUrl = `${publicEnv.NEXT_PUBLIC_SITE_URL}/settings`;
  const { html, text } = renderEmail({
    heading: reminderSubject(items),
    intro: `${firstName ? `Hi ${firstName}, h` : "H"}ere is what is coming up in your vault.`,
    rows: items
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .map((item) => ({ title: item.title, detail: describe(item) })),
    button: {
      label: "Open your vault",
      url: `${publicEnv.NEXT_PUBLIC_SITE_URL}/dashboard`,
    },
    footer: [
      `You get these because reminders are on. Choose when you are reminded in <a href="${escapeHtml(settingsUrl)}" style="color:#737373">Settings</a>, or <a href="${escapeHtml(links.page)}" style="color:#737373">unsubscribe from reminder emails</a>.`,
    ],
  });

  return {
    subject: reminderSubject(items),
    html,
    text,
    // One-click unsubscribe (RFC 8058) for Gmail and Outlook.
    headers: {
      "List-Unsubscribe": `<${links.oneClick}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

export function inviteEmail({
  inviterName,
  householdName,
  role,
  link,
}: {
  inviterName: string;
  householdName: string;
  role: string;
  link: string;
}) {
  const subject = `${inviterName} invited you to ${householdName} on Life Admin Vault`;
  const { html, text } = renderEmail({
    heading: `Join ${householdName}`,
    intro: `${inviterName} invited you to join their household as ${role === "admin" ? "an" : "a"} ${role}, to share documents, expiry dates and subscriptions.`,
    button: { label: "Accept the invite", url: link },
    footer: [
      "The link works once, only for this email address, and expires in 7 days.",
      "If you were not expecting this, you can ignore this email.",
    ],
  });
  return { subject, html, text };
}
