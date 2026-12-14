import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

import { DOCUMENT_FILES_BUCKET } from "./constants";

/**
 * Photos live in Storage, outside the database cascade, so deleting a
 * household would leave them behind. Call this BEFORE deleting the household
 * (afterwards the document_files rows that list them are gone).
 * Failures are logged, not thrown: the nightly cron sweeps up leftovers.
 */
export async function removeHouseholdPhotos(
  supabase: SupabaseClient<Database>,
  householdId: string,
) {
  const { data: files } = await supabase
    .from("document_files")
    .select("storage_path")
    .eq("household_id", householdId);
  const paths = (files ?? []).map((f) => f.storage_path);

  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage
      .from(DOCUMENT_FILES_BUCKET)
      .remove(paths.slice(i, i + 100));
    if (error) {
      console.error("[storage] orphaned photos", { count: paths.length });
    }
  }
}
