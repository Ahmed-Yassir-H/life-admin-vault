import "server-only";

import { z } from "zod";

/**
 * Server-only environment variables. The `server-only` import makes the build
 * fail if any client component ever imports this file, so secrets such as the
 * Supabase secret key can never end up in the browser bundle.
 *
 * Values used only by later features (email, cron) are read lazily through
 * `requireServerEnv()` so the app still boots while those features are not
 * configured yet.
 */
/** `KEY=` (empty) in an env file means "not set", not an invalid value. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: optional(z.string().min(1)),
  RESEND_API_KEY: optional(z.string().min(1)),
  // "Life Admin Vault <you@example.com>". With Gmail it must be the Gmail
  // address itself (Gmail rewrites any other sender).
  EMAIL_FROM: optional(z.string().min(3)),
  // Any SMTP server, e.g. a dedicated Gmail account: smtp.gmail.com, 587,
  // the Gmail address, and an app password (needs 2-Step Verification).
  SMTP_HOST: optional(z.string().min(1)),
  SMTP_PORT: optional(z.coerce.number().int().min(1).max(65535)),
  SMTP_USER: optional(z.string().min(1)),
  SMTP_PASSWORD: optional(z.string().min(1)),
  CRON_SECRET: optional(z.string().min(32)),
  UNSUBSCRIBE_SECRET: optional(z.string().min(32)),
  DEMO_EMAIL: optional(z.email()),
  // Local development only: Mailpit (from `supabase start`) catches emails.
  MAILPIT_URL: optional(z.url()),
});

type ServerEnv = z.infer<typeof serverEnvSchema>;

const parsed = serverEnvSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(
    `Invalid server environment variables:\n${z.prettifyError(parsed.error)}`,
  );
}

export const serverEnv: ServerEnv = parsed.data;

/** Returns a server env value or throws a clear error if it is missing. */
export function requireServerEnv<K extends keyof ServerEnv>(
  key: K,
): NonNullable<ServerEnv[K]> {
  const value = serverEnv[key];
  if (value === undefined || value === null || value === "") {
    throw new Error(`Missing required server environment variable: ${key}`);
  }
  return value as NonNullable<ServerEnv[K]>;
}
