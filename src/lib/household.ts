import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { requireUser } from "@/lib/auth/session";
import { type IsoDate, todayInTimeZone } from "@/lib/domain/dates";
import { routes } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";
import type { HouseholdRole } from "@/types/db";

const FALLBACK_TIME_ZONE = "Europe/London";

/** An unknown time zone name must not crash the page. */
function safeToday(timeZone: string): IsoDate {
  try {
    return todayInTimeZone(timeZone);
  } catch {
    return todayInTimeZone(FALLBACK_TIME_ZONE);
  }
}

export type ActiveHousehold = {
  id: string;
  name: string;
  baseCurrency: string;
  role: HouseholdRole;
  /** Today's date in the user's time zone, for status calculations. */
  today: IsoDate;
  userId: string;
};

/**
 * The household the user is currently looking at, plus their role in it.
 * Cached per request, so every component can call it freely.
 */
export const getActiveHousehold = cache(async (): Promise<ActiveHousehold> => {
  const user = await requireUser();
  const supabase = await createClient();

  const [{ data: profile, error: profileError }, { data: memberships, error }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("active_household_id, timezone")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("household_members")
        .select("role, household:households (id, name, base_currency)")
        .eq("user_id", user.id)
        .order("created_at"),
    ]);

  if (profileError || error) {
    throw new Error("Could not load your household.");
  }

  // A valid login token but no profile means the account was deleted while
  // the token (which lasts up to an hour) was still in the browser. End the
  // session cleanly instead of crashing.
  if (!profile) redirect(routes.sessionEnded);

  // Prefer the saved active household; fall back to the first one joined.
  const membership =
    memberships.find((m) => m.household?.id === profile.active_household_id) ??
    memberships[0];

  if (!membership?.household) {
    // Every account gets a household at sign up; this only happens if the
    // user left all of them. Phase 6 adds a "create household" screen.
    throw new Error("You are not a member of any household yet.");
  }

  return {
    id: membership.household.id,
    name: membership.household.name,
    baseCurrency: membership.household.base_currency,
    role: membership.role,
    today: safeToday(profile.timezone),
    userId: user.id,
  };
});
