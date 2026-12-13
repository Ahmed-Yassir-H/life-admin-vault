import { describe, expect, it } from "vitest";

import { isProtectedPath, routes, safeRedirectPath } from "./routes";

describe("safeRedirectPath", () => {
  it("allows paths on this site", () => {
    expect(safeRedirectPath("/documents/123")).toBe("/documents/123");
    expect(safeRedirectPath("/documents?status=expired")).toBe(
      "/documents?status=expired",
    );
  });

  it("falls back to the dashboard when nothing is given", () => {
    expect(safeRedirectPath(null)).toBe(routes.dashboard);
    expect(safeRedirectPath(undefined)).toBe(routes.dashboard);
    expect(safeRedirectPath("")).toBe(routes.dashboard);
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "evil.example/path",
  ])("blocks open redirect attempt %s", (attempt) => {
    expect(safeRedirectPath(attempt)).toBe(routes.dashboard);
  });
});

describe("isProtectedPath", () => {
  it("protects app pages and their sub pages", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/documents/abc")).toBe(true);
    expect(isProtectedPath("/settings")).toBe(true);
  });

  it("leaves public pages alone", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/login")).toBe(false);
    // A look-alike prefix must not count as protected.
    expect(isProtectedPath("/documentsfoo")).toBe(false);
  });
});
