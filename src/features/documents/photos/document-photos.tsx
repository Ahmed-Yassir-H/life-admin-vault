import { Camera } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { IsoDate } from "@/lib/domain/dates";

import { MAX_PHOTOS_PER_DOCUMENT } from "./constants";
import { PhotoGallery } from "./photo-gallery";
import { PhotoUploader } from "./photo-uploader";
import { listDocumentPhotos } from "./queries";

export async function DocumentPhotos({
  householdId,
  documentId,
  documentTitle,
  editable,
  today,
}: {
  householdId: string;
  documentId: string;
  documentTitle: string;
  editable: boolean;
  today: IsoDate;
}) {
  const photos = await listDocumentPhotos(householdId, documentId);
  const hasFront = photos.some((p) => p.side === "front");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Photos</CardTitle>
        <CardDescription>
          Stored privately. Links to each photo expire after a minute.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {photos.length > 0 ? (
          <PhotoGallery
            photos={photos}
            documentTitle={documentTitle}
            editable={editable}
          />
        ) : (
          <EmptyState
            icon={Camera}
            title="No photos yet"
            description={
              editable
                ? "Add the front and back. We can read the expiry date for you."
                : "Nobody has added photos of this document."
            }
          />
        )}
        {editable && photos.length < MAX_PHOTOS_PER_DOCUMENT && (
          <PhotoUploader
            householdId={householdId}
            documentId={documentId}
            today={today}
            defaultSide={hasFront ? "back" : "front"}
          />
        )}
      </CardContent>
    </Card>
  );
}
