"use client";

import { useCallback, useState } from "react";

import type { IsoDate } from "@/lib/domain/dates";

import { parseDocumentText, type ScannedDetails } from "./parse-document";
import { prepareForOcr } from "./preprocess";

export type ScanState =
  | { status: "idle" }
  | { status: "running"; progress: number; step: string }
  | {
      status: "done";
      details: ScannedDetails;
      /**
       * What the scanner read, shown only if the user asks ("What did the
       * scanner read?"). It stays in this browser tab's memory and is never
       * sent anywhere, and it is gone when the page is left.
       */
      text: string;
    }
  | { status: "error"; message: string };

/**
 * Reads text from a photo with Tesseract.js, entirely in the browser.
 *
 * * Privacy: the photo is never sent to an OCR or AI service.
 * * Cost: free, no API key.
 * * Accuracy: two passes. First the whole (cleaned up) photo, then only the
 *   bottom part where passports and ID cards print the machine readable
 *   lines, allowing only the characters those lines can contain (A-Z, 0-9
 *   and "<"). That second pass reads the code far more reliably.
 * * Speed: Tesseract (about 7 MB) is only downloaded the first time someone
 *   scans, via a dynamic import, so it never slows down normal page loads.
 *   Files come from our own /tesseract folder, not a CDN.
 */
export function useExpiryScan(today: IsoDate) {
  const [state, setState] = useState<ScanState>({ status: "idle" });

  const scan = useCallback(
    async (image: Blob) => {
      setState({
        status: "running",
        progress: 0,
        step: "Loading the scanner…",
      });
      try {
        const [{ createWorker, PSM }, canvas] = await Promise.all([
          import("tesseract.js"),
          prepareForOcr(image),
        ]);
        // Pass 1 fills the bar to 70%, pass 2 the rest.
        let pass = 1;
        const worker = await createWorker("eng", 1, {
          workerPath: "/tesseract/worker.min.js",
          corePath: "/tesseract/core",
          langPath: "/tesseract/lang",
          // Load the worker from its real URL. A blob: worker would inherit the
          // page's strict CSP and be unable to load the OCR engine.
          workerBlobURL: false,
          logger: (message) => {
            if (message.status === "recognizing text") {
              setState({
                status: "running",
                progress: Math.round(
                  pass === 1
                    ? message.progress * 70
                    : 70 + message.progress * 30,
                ),
                step:
                  pass === 1
                    ? "Reading the photo…"
                    : "Reading the machine readable code…",
              });
            }
          },
        });

        try {
          const full = await worker.recognize(canvas, { rotateAuto: true });

          pass = 2;
          await worker.setParameters({
            tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
            tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
          });
          const bottom = Math.round(canvas.height * 0.62);
          const mrz = await worker.recognize(canvas, {
            rectangle: {
              left: 0,
              top: bottom,
              width: canvas.width,
              height: canvas.height - bottom,
            },
          });

          const text = `${full.data.text}\n${mrz.data.text}`;
          setState({
            status: "done",
            details: parseDocumentText(text, today),
            text,
          });
        } finally {
          await worker.terminate();
        }
      } catch (error) {
        console.error("OCR failed", error);
        setState({
          status: "error",
          message:
            "We could not read that photo. You can still type the date in.",
        });
      }
    },
    [today],
  );

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { state, scan, reset };
}
