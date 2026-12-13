import type { PostgrestError } from "@supabase/supabase-js";

/**
 * Turns a database error into a message a person can act on. The raw error
 * is logged on the server only, because it can reveal table or policy names.
 */
export function friendlyDbError(
  error: PostgrestError,
  context: string,
): string {
  console.error(`[db] ${context}`, {
    code: error.code,
    message: error.message,
    details: error.details,
  });

  switch (error.code) {
    case "42501": // RLS or privilege check failed
      return "You do not have permission to do that in this household.";
    case "23503": // foreign key
      return "Something this refers to no longer exists. Refresh the page and try again.";
    case "23505": // unique
      return "That already exists.";
    case "23514": // check constraint
      return "Some of the details are not valid. Please check the form.";
    default:
      return "Something went wrong on our side. Please try again.";
  }
}
