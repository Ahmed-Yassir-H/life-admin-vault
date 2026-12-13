import "server-only";

import { createClient } from "@/lib/supabase/server";

import { DOCUMENT_FILES_BUCKET, SIGNED_URL_SECONDS } from "./constants";

/**
 * Photos for one document, each with a short-lived signed URL.
 *
 * The bucket is private: there is no permanent public link to any photo.
 * Signed URLs are created with the user's own session, so storage RLS checks
 * membership first, and each link stops working after 60 seconds. A copied
 * link is useless shortly after it was created.
 */
export async function listDocumentPhotos(
  householdId: string,
  documentId: string,
) {
  const supabase = await createClient();
  const { data: files, error } = await supabase
    .from("document_files")
    .select("id, side, storage_path, created_at")
    .eq("household_id", householdId)
    .eq("document_id", documentId)
    .order("created_at");

  if (error) throw new Error("Could not load photos.");
  if (files.length === 0) return [];

  const { data: signed, error: signError } = await supabase.storage
    .from(DOCUMENT_FILES_BUCKET)
    .createSignedUrls(
      files.map((f) => f.storage_path),
      SIGNED_URL_SECONDS,
    );
  if (signError) throw new Error("Could not load photos.");

  const urlByPath = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return files.map((file) => ({
    id: file.id,
    side: file.side,
    url: urlByPath.get(file.storage_path) ?? null,
  }));
}

export type DocumentPhoto = Awaited<
  ReturnType<typeof listDocumentPhotos>
>[number];
