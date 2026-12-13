import { z } from "zod";

/**
 * Public environment variables (safe to ship to the browser).
 *
 * Next.js only inlines `NEXT_PUBLIC_*` values when they are referenced
 * literally (`process.env.NEXT_PUBLIC_X`), so each one is listed by name
 * instead of passing `process.env` straight to Zod.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
});

const parsed = publicEnvSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
});

if (!parsed.success) {
  // Fail fast with a readable message instead of a confusing runtime error later.
  throw new Error(
    `Invalid public environment variables:\n${z.prettifyError(parsed.error)}\n` +
      "Copy .env.example to .env.local and fill in the values.",
  );
}

export const publicEnv = parsed.data;
