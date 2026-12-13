import type { NextConfig } from "next";

/**
 * Security headers sent on every response. The Content-Security-Policy is not
 * here: it needs a fresh nonce per request, so proxy.ts sets it.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // Camera is allowed for our own pages only (document photos in Phase 4).
    value: "camera=(self), microphone=(), geolocation=(), browsing-topics=()",
  },
  ...(process.env.NODE_ENV === "production"
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  // Cache Components / Partial Prefetching are intentionally OFF.
  // Every page in this app shows private, per-user data, so there is little to
  // prerender, and nonce-based CSP requires pages to render per request
  // (Partial Prerendering is incompatible with nonces).
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: {
    // Pin the project root (a stray lockfile in a parent folder confuses detection).
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // OCR engine and language data (about 7 MB): download once, then cache.
        source: "/tesseract/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
    ];
  },
};

export default nextConfig;
