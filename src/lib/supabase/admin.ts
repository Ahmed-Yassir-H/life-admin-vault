import "server-only";

import { createClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env/public";
import { requireServerEnv } from "@/lib/env/server";
import type { Database } from "@/types/database";

/**
 * Admin client that BYPASSES Row Level Security.
 *
 * Only use it in trusted server code that has its own authorization check,
 * such as the cron route (protected by CRON_SECRET) and the seed script.
 * Never call it with input you have not validated, and never import it from
 * a Client Component (the `server-only` import above breaks the build if you do).
 */
export function createAdminClient() {
  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    requireServerEnv("SUPABASE_SECRET_KEY"),
    {
      auth: { autoRefreshToken: false, persistSession: false },
    },
  );
}
