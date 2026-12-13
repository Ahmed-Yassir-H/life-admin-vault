/**
 * Detects an image type from its first bytes ("magic bytes").
 *
 * A file's name and its claimed MIME type are both set by the client, so
 * either can lie. The bytes cannot: a JPEG always starts FF D8 FF, and so on.
 * Only the three formats we produce are recognised. SVG and HTML never are,
 * because they can carry scripts.
 *
 * Based on the Dev Pattern "Fix - Upload file-type spoofing".
 */
export type ImageMime = "image/jpeg" | "image/png" | "image/webp";

export const EXTENSION_BY_MIME: Record<ImageMime, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const MIME_BY_EXTENSION: Record<string, ImageMime> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, i) => bytes[offset + i] === byte);

const ascii = (bytes: Uint8Array, start: number, end: number) =>
  String.fromCharCode(...bytes.slice(start, end));

export function detectImageMime(bytes: Uint8Array): ImageMime | null {
  if (bytes.length < 12) return null;
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}
