/** Private Supabase Storage bucket (created in the storage migration). */
export const DOCUMENT_FILES_BUCKET = "document-files";

/** Same limit as the bucket and the document_files table (5 MB). */
export const MAX_STORED_BYTES = 5 * 1024 * 1024;

/** Photos straight from a phone camera can be large; we shrink them first. */
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;

export const ACCEPTED_INPUT_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const MAX_PHOTOS_PER_DOCUMENT = 6;

/** Signed URLs stop working after this many seconds. */
export const SIGNED_URL_SECONDS = 60;

export const SIDE_LABELS = {
  front: "Front",
  back: "Back",
  other: "Other page",
} as const;
