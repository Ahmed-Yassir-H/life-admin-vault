import { createClient } from "@/lib/supabase/client";
import type { FileSide } from "@/types/db";

import { finalizeDocumentPhoto } from "./actions";
import { DOCUMENT_FILES_BUCKET } from "./constants";
import { PhotoError } from "./prepare-photo";
import { photoPath } from "./schema";

/**
 * Uploads an already-compressed photo straight from the browser to private
 * storage, then asks the server to verify it (see finalizeDocumentPhoto).
 */
export async function uploadDocumentPhoto({
  householdId,
  documentId,
  file,
  extension,
  side,
}: {
  householdId: string;
  documentId: string;
  file: File;
  extension: "jpg" | "png" | "webp";
  side: FileSide;
}) {
  const fileId = crypto.randomUUID();
  const supabase = createClient();

  const { error } = await supabase.storage
    .from(DOCUMENT_FILES_BUCKET)
    .upload(photoPath(householdId, documentId, fileId, extension), file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });
  if (error) {
    throw new PhotoError(
      "The upload failed. Check your connection and try again.",
    );
  }

  const result = await finalizeDocumentPhoto({
    documentId,
    fileId,
    extension,
    side,
  });
  if (!result.ok) throw new PhotoError(result.error);
}
