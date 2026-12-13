"use client";

import { useEffect, useState } from "react";

import { PhotoError, preparePhoto } from "./prepare-photo";

export type PreparedPhoto = Awaited<ReturnType<typeof preparePhoto>> & {
  previewUrl: string;
};

/** Compresses a chosen photo and keeps a local preview URL for it. */
export function usePhotoPicker() {
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);

  // Free the preview's memory when it is replaced or the component unmounts.
  useEffect(() => {
    return () => {
      if (photo) URL.revokeObjectURL(photo.previewUrl);
    };
  }, [photo]);

  async function pick(file: File | undefined): Promise<PreparedPhoto | null> {
    if (!file) return null;
    setError(null);
    setIsPreparing(true);
    try {
      const prepared = await preparePhoto(file);
      const next = {
        ...prepared,
        previewUrl: URL.createObjectURL(prepared.file),
      };
      setPhoto(next);
      return next;
    } catch (err) {
      setError(
        err instanceof PhotoError
          ? err.message
          : "We could not open that photo. Try another one.",
      );
      return null;
    } finally {
      setIsPreparing(false);
    }
  }

  function clear() {
    setPhoto(null);
    setError(null);
  }

  return { photo, error, isPreparing, pick, clear };
}
