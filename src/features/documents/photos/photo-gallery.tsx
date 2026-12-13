"use client";

import { ImageOff, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { deleteDocumentPhoto } from "./actions";
import { SIDE_LABELS } from "./constants";
import type { DocumentPhoto } from "./queries";

/*
 * Plain <img> on purpose: next/image would fetch these private photos through
 * our own server and cache them under a URL, outside storage access rules.
 * The signed URLs are short-lived and only ever reach the signed-in user.
 */
/* eslint-disable @next/next/no-img-element */

export function PhotoGallery({
  photos,
  documentTitle,
  editable,
}: {
  photos: DocumentPhoto[];
  documentTitle: string;
  editable: boolean;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {photos.map((photo) => {
        const label = `${SIDE_LABELS[photo.side]} of ${documentTitle}`;
        return (
          <li key={photo.id} className="group relative">
            {photo.url ? (
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="block w-full overflow-hidden rounded-lg border bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    aria-label={`View ${label}`}
                  >
                    <img
                      src={photo.url}
                      alt={label}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[4/3] w-full object-cover transition-transform group-hover:scale-[1.02]"
                    />
                  </button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl">
                  <DialogTitle>{label}</DialogTitle>
                  <img
                    src={photo.url}
                    alt={label}
                    className="max-h-[75vh] w-full rounded-md object-contain"
                  />
                </DialogContent>
              </Dialog>
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center rounded-lg border bg-muted">
                <ImageOff
                  className="size-6 text-muted-foreground"
                  aria-hidden
                />
                <span className="sr-only">Photo unavailable</span>
              </div>
            )}
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {SIDE_LABELS[photo.side]}
              </span>
              {editable && <DeletePhotoButton id={photo.id} label={label} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function DeletePhotoButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-xs" aria-label={`Delete ${label}`}>
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
          <AlertDialogDescription>
            The {label.toLowerCase()} will be removed from the vault for
            everyone in the household.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const result = await deleteDocumentPhoto(id);
                if (result.ok) {
                  toast.success("Photo deleted");
                  router.refresh();
                } else {
                  toast.error(result.error);
                }
              })
            }
          >
            {isPending && <Loader2 className="animate-spin" aria-hidden />}
            Delete photo
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
