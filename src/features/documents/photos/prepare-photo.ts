import imageCompression from "browser-image-compression";

import { EXTENSION_BY_MIME, type ImageMime } from "@/lib/files/image-signature";

import { ACCEPTED_INPUT_TYPES, MAX_INPUT_BYTES } from "./constants";

export class PhotoError extends Error {}

/** Safari cannot ENCODE WebP from a canvas, so fall back to JPEG there. */
function bestOutputType(): ImageMime {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  return canvas.toDataURL("image/webp").startsWith("data:image/webp")
    ? "image/webp"
    : "image/jpeg";
}

/**
 * Shrinks a photo in the browser before upload:
 *   * max 2000 px on the long side, about 1 MB: fast uploads, little storage
 *     (the free tier has 1 GB), still sharp enough to read text;
 *   * re-encoded through a canvas, which drops ALL metadata. Phone photos
 *     carry EXIF data such as GPS location, which a document vault must not
 *     keep.
 */
export async function preparePhoto(file: File): Promise<{
  file: File;
  mime: ImageMime;
  extension: (typeof EXTENSION_BY_MIME)[ImageMime];
}> {
  if (!ACCEPTED_INPUT_TYPES.includes(file.type)) {
    throw new PhotoError(
      "Please choose a JPEG, PNG or WebP photo. (On iPhone, use the camera or 'Most compatible' format.)",
    );
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new PhotoError(
      "That photo is over 25 MB. Please choose a smaller one.",
    );
  }

  const mime = bestOutputType();
  const compressed = await imageCompression(file, {
    maxSizeMB: 1,
    maxWidthOrHeight: 2000,
    initialQuality: 0.85,
    fileType: mime,
    preserveExif: false,
    // The library's web worker loads a script from a public CDN, which our
    // CSP blocks (and we do not want). One photo on the main thread is fine.
    useWebWorker: false,
  });

  const extension = EXTENSION_BY_MIME[mime];
  return {
    file: new File([compressed], `photo.${extension}`, { type: mime }),
    mime,
    extension,
  };
}
