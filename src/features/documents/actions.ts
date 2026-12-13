"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  type ActionResult,
  failure,
  validationFailed,
} from "@/lib/action-result";
import { isIsoDate } from "@/lib/domain/dates";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";
import { friendlyDbError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

import { DOCUMENT_FILES_BUCKET } from "./photos/constants";
import { documentIdSchema, type DocumentInput, documentSchema } from "./schema";

const NO_PERMISSION =
  "You can view this household's documents but not change them. Ask an admin for member access.";

/** Map validated form values to database column names. */
function toRow(input: DocumentInput) {
  return {
    person_id: input.personId,
    type: input.type,
    title: input.title,
    number_last4: input.documentNumber,
    issuing_country: input.issuingCountry,
    issue_date: input.issueDate,
    expiry_date: input.expiryDate,
    notes: input.notes,
    reminders_enabled: input.remindersEnabled,
  };
}

/**
 * Returns the new id instead of redirecting, so the form can upload a
 * scanned photo for the new document before moving to its page.
 */
export async function createDocument(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const household = await getActiveHousehold();
  // A friendly early answer. RLS would refuse the insert anyway.
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .insert({ ...toRow(parsed.data), household_id: household.id })
    .select("id")
    .single();

  if (error) return failure(friendlyDbError(error, "createDocument"));

  revalidatePath(routes.documents);
  revalidatePath(routes.dashboard);
  return { ok: true, data: { id: data.id } };
}

export async function updateDocument(
  id: unknown,
  input: unknown,
): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const documentId = documentIdSchema.safeParse(id);
  if (!documentId.success) return failure("That document could not be found.");

  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .update(toRow(parsed.data))
    .eq("id", documentId.data)
    .eq("household_id", household.id)
    .select("id");

  if (error) return failure(friendlyDbError(error, "updateDocument"));
  // RLS hides rows you may not change, so "0 rows" means not found or not allowed.
  if (data.length === 0) return failure("That document could not be found.");

  revalidatePath(routes.documents);
  revalidatePath(`${routes.documents}/${documentId.data}`);
  revalidatePath(routes.dashboard);
  redirect(`${routes.documents}/${documentId.data}?saved=updated`);
}

export async function deleteDocument(id: unknown): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const documentId = documentIdSchema.safeParse(id);
  if (!documentId.success) return failure("That document could not be found.");

  const supabase = await createClient();

  // Note the photo files first: deleting the document removes their rows
  // (ON DELETE CASCADE), but files in storage must be removed separately.
  const { data: files } = await supabase
    .from("document_files")
    .select("storage_path")
    .eq("document_id", documentId.data);

  const { data, error } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId.data)
    .eq("household_id", household.id)
    .select("id");

  if (error) return failure(friendlyDbError(error, "deleteDocument"));
  if (data.length === 0) return failure("That document could not be found.");

  const paths = (files ?? []).map((f) => f.storage_path);
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from(DOCUMENT_FILES_BUCKET)
      .remove(paths);
    if (storageError) console.error("[storage] orphaned photos", { paths });
  }

  revalidatePath(routes.documents);
  revalidatePath(routes.dashboard);
  return { ok: true, message: "Document deleted." };
}

const expiryUpdateSchema = z.object({
  documentId: documentIdSchema,
  expiryDate: z.string().refine(isIsoDate, "Enter a valid date"),
});

/** Used by smart scan on the document page, after the user picks a date. */
export async function setDocumentExpiry(input: unknown): Promise<ActionResult> {
  const household = await getActiveHousehold();
  if (!canEdit(household.role)) return failure(NO_PERMISSION);

  const parsed = expiryUpdateSchema.safeParse(input);
  if (!parsed.success) return validationFailed(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .update({ expiry_date: parsed.data.expiryDate })
    .eq("id", parsed.data.documentId)
    .eq("household_id", household.id)
    .select("id");

  // 23514: the new expiry date is before the issue date.
  if (error?.code === "23514") {
    return failure("That date is before the document's issue date.");
  }
  if (error) return failure(friendlyDbError(error, "setDocumentExpiry"));
  if (data.length === 0) return failure("That document could not be found.");

  revalidatePath(`${routes.documents}/${parsed.data.documentId}`);
  revalidatePath(routes.documents);
  revalidatePath(routes.dashboard);
  return { ok: true, message: "Expiry date updated." };
}
