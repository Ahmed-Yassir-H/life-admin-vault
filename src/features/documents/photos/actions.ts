"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  type ActionResult,
  failure,
  validationFailed,
} from "@/lib/action-result";
import { canEdit } from "@/lib/domain/roles";
import {
  detectImageMime,
  MIME_BY_EXTENSION,
} from "@/lib/files/image-signature";
import { requireUser } from "@/lib/auth/session";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";
import { friendlyDbError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

import {
  DOCUMENT_FILES_BUCKET,
  MAX_PHOTOS_PER_DOCUMENT,
  MAX_STORED_BYTES,
} from "./constants";
import { finalizePhotoSchema, photoPath } from "./schema";

const NO_PERMISSION =
  "You can view photos in this household but not change them.";

/**
 * Step 2 of an upload. The browser has already put the file straight into
 * private storage (step 1, allowed by storage RLS). Before the photo becomes
 * part of the document we re-check the STORED bytes on the server:
 * the client could have skipped our compression or lied about the type.
 * If anything is wrong, the file is deleted again.
 *
 * Why upload directly instead of through the server? Files never pass
 * through our serverless function (Vercel limits request bodies to 4.5 MB),
 * and it costs no server bandwidth.
 */
export async function finalizeDocumentPhoto(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const parsed = finalizePhotoSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);
  const { documentId, fileId, extension, side } = parsed.data;

  const supabase = await createClient();
  const storage = supabase.storage.from(DOCUMENT_FILES_BUCKET);
  // The path is rebuilt here from validated parts, never taken from the client.
  const path = photoPath(household.id, documentId, fileId, extension);

  const discard = async (message: string) => {
    await storage.remove([path]);
    return failure(message);
  };

  // Shared demo: no stranger's photo should ever reach the next visitor.
  // The file the browser just uploaded is removed straight away.
  if ((await requireUser()).isDemo) {
    return discard(
      "Photo uploads are turned off in the shared demo. Smart scan still works: it reads the photo on your device.",
    );
  }

  const { count, error: countError } = await supabase
    .from("document_files")
    .select("id", { count: "exact", head: true })
    .eq("document_id", documentId);
  if (countError) return discard(friendlyDbError(countError, "countPhotos"));
  if ((count ?? 0) >= MAX_PHOTOS_PER_DOCUMENT) {
    return discard(
      `A document can have up to ${MAX_PHOTOS_PER_DOCUMENT} photos.`,
    );
  }

  const { data: blob, error: downloadError } = await storage.download(path);
  if (downloadError || !blob) {
    return failure("We could not find the uploaded photo. Please try again.");
  }

  if (blob.size === 0 || blob.size > MAX_STORED_BYTES) {
    return discard(
      "That photo is too large after compression. Try another one.",
    );
  }

  const head = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
  const mime = MIME_BY_EXTENSION[extension]!;
  if (detectImageMime(head) !== mime) {
    return discard("That file is not a valid image.");
  }

  const { error } = await supabase.from("document_files").insert({
    id: fileId,
    document_id: documentId,
    household_id: household.id,
    storage_path: path,
    side,
    mime_type: mime,
    size_bytes: blob.size,
  });
  if (error) return discard(friendlyDbError(error, "finalizeDocumentPhoto"));

  revalidatePath(`${routes.documents}/${documentId}`);
  return { ok: true, data: { id: fileId } };
}

export async function deleteDocumentPhoto(
  fileId: unknown,
): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const id = z.uuid().safeParse(fileId);
  if (!id.success) return failure("That photo could not be found.");

  const supabase = await createClient();
  // Delete the row first: the app never shows a photo whose file is gone.
  // If removing the file then fails, it is an invisible private orphan,
  // which is logged for clean-up.
  const { data, error } = await supabase
    .from("document_files")
    .delete()
    .eq("id", id.data)
    .eq("household_id", household.id)
    .select("storage_path, document_id");

  if (error) return failure(friendlyDbError(error, "deleteDocumentPhoto"));
  const row = data[0];
  if (!row) return failure("That photo could not be found.");

  const { error: storageError } = await supabase.storage
    .from(DOCUMENT_FILES_BUCKET)
    .remove([row.storage_path]);
  if (storageError) {
    console.error("[storage] orphaned photo", { path: row.storage_path });
  }

  revalidatePath(`${routes.documents}/${row.document_id}`);
  return { ok: true, message: "Photo deleted." };
}
