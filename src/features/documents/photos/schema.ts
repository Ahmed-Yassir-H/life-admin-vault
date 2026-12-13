import { z } from "zod";

import { Constants } from "@/types/database";

export const finalizePhotoSchema = z.object({
  documentId: z.uuid(),
  fileId: z.uuid(),
  extension: z.enum(["jpg", "png", "webp"]),
  side: z.enum(Constants.public.Enums.file_side),
});

export type FinalizePhotoInput = z.infer<typeof finalizePhotoSchema>;

/** The one place storage paths are built: <household>/<document>/<file>.<ext> */
export function photoPath(
  householdId: string,
  documentId: string,
  fileId: string,
  extension: string,
) {
  return `${householdId}/${documentId}/${fileId}.${extension}`;
}
