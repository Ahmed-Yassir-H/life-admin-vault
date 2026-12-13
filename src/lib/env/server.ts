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
const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).optional(),
  CRON_SECRET: z.string().min(32).optional(),
  UNSUBSCRIBE_SECRET: z.string().min(32).optional(),
  DEMO_EMAIL: z.email().optional(),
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
