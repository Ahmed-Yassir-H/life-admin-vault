"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  type ActionResult,
  failure,
  validationFailed,
} from "@/lib/action-result";
import { canEdit } from "@/lib/domain/roles";
import { getActiveHousehold } from "@/lib/household";
import { routes } from "@/lib/routes";
import { friendlyDbError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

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

export async function createDocument(input: unknown): Promise<ActionResult> {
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
  redirect(`${routes.documents}/${data.id}?saved=created`);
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
  const { data, error } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId.data)
    .eq("household_id", household.id)
    .select("id");

  if (error) return failure(friendlyDbError(error, "deleteDocument"));
  if (data.length === 0) return failure("That document could not be found.");

  revalidatePath(routes.documents);
  revalidatePath(routes.dashboard);
  return { ok: true, message: "Document deleted." };
}
