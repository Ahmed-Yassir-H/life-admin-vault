import { describe, expect, it } from "vitest";

import { detectImageMime } from "./image-signature";

const bytes = (...values: number[]) =>
  Uint8Array.from([...values, ...new Array(16).fill(0)]);
const text = (value: string) =>
  Uint8Array.from([...value].map((c) => c.charCodeAt(0)));

describe("detectImageMime", () => {
  it("recognises JPEG, PNG and WebP by their first bytes", () => {
    expect(detectImageMime(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(
      detectImageMime(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)),
    ).toBe("image/png");
    expect(detectImageMime(text("RIFF\u0000\u0000\u0000\u0000WEBPVP8 "))).toBe(
      "image/webp",
    );
  });

  it("rejects files that only pretend to be images", () => {
    expect(
      detectImageMime(text("<svg xmlns='http://www.w3.org/2000/svg'>")),
    ).toBeNull();
    expect(
      detectImageMime(text("<!doctype html><script>alert(1)</script>")),
    ).toBeNull();
    expect(detectImageMime(text("%PDF-1.7 fake image content"))).toBeNull();
    expect(
      detectImageMime(text("RIFF\u0000\u0000\u0000\u0000WAVEfmt ")),
    ).toBeNull();
  });

  it("rejects files too short to identify", () => {
    expect(detectImageMime(Uint8Array.from([0xff, 0xd8]))).toBeNull();
  });
});
