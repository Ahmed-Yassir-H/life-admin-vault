import "server-only";

import nodemailer from "nodemailer";

import { serverEnv } from "@/lib/env/server";

import { smtpFrom, smtpOptions } from "./smtp";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
  /** Same key = same email: Resend will not send it twice within 24 hours. */
  idempotencyKey?: string;
};

export type SendResult =
  | { status: "sent"; provider: "resend" | "smtp" | "mailpit"; id: string }
  | { status: "skipped"; reason: string }
  | { status: "failed"; error: string };

const DEFAULT_FROM = "Life Admin Vault <reminders@life-admin-vault.local>";

function parseFrom(from: string) {
  const match = /^(.*?)\s*<([^>]+)>$/.exec(from.trim());
  return match
    ? { name: match[1]!.replace(/^"|"$/g, ""), email: match[2]! }
    : { name: "", email: from.trim() };
}

/**
 * Sends one email, through the first provider that is configured:
 *   * Resend (needs a domain you own; free tier 100 emails a day).
 *   * SMTP, e.g. a dedicated Gmail account with an app password (free,
 *     500 emails a day). Once per run duplicates are prevented by the
 *     reminder_log claim, not by the provider.
 *   * Local development: Mailpit, which `supabase start` runs. Nothing
 *     leaves the computer; open http://127.0.0.1:54324 to read the email.
 *   * Neither configured: nothing is sent and the caller records "skipped",
 *     so the app still works (the in-app outbox shows what would be sent).
 * Never throws: failures come back as a result, so one bad address cannot
 * stop a whole reminder run.
 */
export async function sendEmail(message: EmailMessage): Promise<SendResult> {
  const smtp = smtpOptions(serverEnv);
  const from =
    (smtp ? smtpFrom(serverEnv.EMAIL_FROM, serverEnv.SMTP_USER) : undefined) ??
    serverEnv.EMAIL_FROM ??
    DEFAULT_FROM;
  const timeout = AbortSignal.timeout(10_000);

  try {
    if (serverEnv.RESEND_API_KEY) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: timeout,
        headers: {
          Authorization: `Bearer ${serverEnv.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          ...(message.idempotencyKey && {
            "Idempotency-Key": message.idempotencyKey,
          }),
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
          headers: message.headers,
        }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
      };
      if (!response.ok || !body.id) {
        return {
          status: "failed",
          error:
            `Resend ${response.status}: ${body.message ?? "unknown error"}`.slice(
              0,
              300,
            ),
        };
      }
      return { status: "sent", provider: "resend", id: body.id };
    }

    if (smtp) {
      const transport = nodemailer.createTransport(smtp);
      try {
        const info = await transport.sendMail({
          from,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
          headers: message.headers,
        });
        if (info.rejected.length > 0) {
          return {
            status: "failed",
            error: "SMTP server rejected the address",
          };
        }
        return { status: "sent", provider: "smtp", id: info.messageId };
      } finally {
        transport.close();
      }
    }

    if (serverEnv.MAILPIT_URL && process.env.NODE_ENV !== "production") {
      const sender = parseFrom(from);
      const response = await fetch(`${serverEnv.MAILPIT_URL}/api/v1/send`, {
        method: "POST",
        signal: timeout,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          From: { Email: sender.email, Name: sender.name },
          To: [{ Email: message.to }],
          Subject: message.subject,
          HTML: message.html,
          Text: message.text,
          Headers: message.headers,
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { ID?: string };
      if (!response.ok || !body.ID) {
        return { status: "failed", error: `Mailpit ${response.status}` };
      }
      return { status: "sent", provider: "mailpit", id: body.ID };
    }

    return { status: "skipped", reason: "No email provider is configured." };
  } catch (error) {
    return {
      status: "failed",
      error:
        error instanceof Error ? error.message.slice(0, 300) : "Unknown error",
    };
  }
}
