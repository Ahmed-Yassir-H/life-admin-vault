import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

/**
 * Copies field errors returned by a Server Action onto React Hook Form, so a
 * server-side validation failure highlights the same fields as a client one.
 */
export function applyFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fieldErrors: Record<string, string[]> | undefined,
) {
  if (!fieldErrors) return;
  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (field === "_form" || !messages[0]) continue;
    setError(field as Path<T>, { type: "server", message: messages[0] });
  }
}
