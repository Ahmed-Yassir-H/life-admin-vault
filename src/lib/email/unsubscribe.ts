import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { publicEnv } from "@/lib/env/public";
import { requireServerEnv } from "@/lib/env/server";

/**
 * Signed unsubscribe links (Dev Pattern "API - Unsubscribe and suppression
 * list"). The link carries the user id plus an HMAC of it, so nobody can
 * unsubscribe someone else by guessing ids, and no login is needed to stop
 * emails. A separate UNSUBSCRIBE_SECRET means rotating other secrets never
 * breaks links in emails already sent.
 */
function sign(userId: string) {
  return createHmac("sha256", requireServerEnv("UNSUBSCRIBE_SECRET"))
    .update(`unsubscribe:${userId}`)
    .digest("base64url")
    .slice(0, 32);
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  if (!/^[0-9a-f-]{36}$/.test(userId) || token?.length !== 32) return false;
  const expected = Buffer.from(sign(userId));
  const given = Buffer.from(token);
  // Compare in constant time so the token cannot be guessed byte by byte.
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeLinks(userId: string) {
  const query = `u=${userId}&t=${sign(userId)}`;
  const base = publicEnv.NEXT_PUBLIC_SITE_URL;
  return {
    /** Page with a confirm button (email scanners open GET links). */
    page: `${base}/unsubscribe?${query}`,
    /** RFC 8058 one-click endpoint, used by Gmail's "Unsubscribe" button. */
    oneClick: `${base}/api/unsubscribe?${query}`,
  };
}
