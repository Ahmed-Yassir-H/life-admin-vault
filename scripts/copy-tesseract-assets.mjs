/**
 * Copies the Tesseract.js OCR files into public/tesseract so they are served
 * from our own domain. No third-party CDN is contacted when a user scans a
 * photo, which keeps the Content Security Policy strict and nothing about
 * the user's activity leaks to another site.
 *
 * Runs automatically after `npm install` (see "postinstall" in package.json).
 */
import { copyFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "public", "tesseract");
const modules = join(root, "node_modules");

const files = [
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  // OCR runs in LSTM-only mode, so only the three LSTM builds are needed.
  // Tesseract picks the fastest one the device supports.
  [
    "tesseract.js-core/tesseract-core-lstm.wasm.js",
    "core/tesseract-core-lstm.wasm.js",
  ],
  [
    "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
    "core/tesseract-core-simd-lstm.wasm.js",
  ],
  [
    "tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js",
    "core/tesseract-core-relaxedsimd-lstm.wasm.js",
  ],
  [
    "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
    "lang/eng.traineddata.gz",
  ],
];

let total = 0;
for (const [from, to] of files) {
  const destination = join(target, to);
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(join(modules, from), destination);
  total += statSync(destination).size;
}

console.log(
  `Copied ${files.length} Tesseract files to public/tesseract (${(total / 1e6).toFixed(1)} MB)`,
);
