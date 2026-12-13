/**
 * Content Security Policy helpers.
 *
 * This file runs inside proxy.ts, so it must only use Web APIs
 * (no Node-only imports such as `crypto` from "node:crypto").
 *
 * A fresh nonce is generated for every request. Only scripts carrying that
 * nonce (Next.js adds it to its own scripts automatically) are allowed to run,
 * which blocks injected scripts even if an XSS bug slipped through.
 */
const isDev = process.env.NODE_ENV !== "production";

function supabaseOrigin(): string {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
      : "";
  } catch {
    return "";
  }
}

export function buildCsp(nonce: string): string {
  const supabase = supabaseOrigin();

  const directives = [
    "default-src 'self'",
    // 'strict-dynamic' lets nonce-approved scripts load their own chunks.
    // 'self' and 'unsafe-inline' are ignored by modern browsers when a nonce
    // is present; they only act as a fallback for very old browsers.
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'self' 'unsafe-inline'${
      isDev ? " 'unsafe-eval'" : ""
    }`,
    // Inline style attributes cannot execute code, and several UI libraries need them.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabase}`.trim(),
    "font-src 'self'",
    `connect-src 'self' ${supabase}${isDev ? " ws: wss:" : ""}`.trim(),
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];

  return directives.join("; ");
}

export function createNonce(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}
