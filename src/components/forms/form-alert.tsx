import { CircleAlert, CircleCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";

/** A form-level message (for errors that do not belong to one field). */
export function FormAlert({
  message,
  variant = "error",
}: {
  message?: string | null;
  variant?: "error" | "success";
}) {
  if (!message) return null;

  return (
    <Alert
      variant={variant === "error" ? "destructive" : "default"}
      role={variant === "error" ? "alert" : "status"}
    >
      {variant === "error" ? <CircleAlert /> : <CircleCheck />}
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
