import "server-only";

import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { serverEnv } from "@/lib/env/server";

/**
 * Checks "Authorization: Bearer <CRON_SECRET>". Vercel Cron sends this header
 * automatically when CRON_SECRET is set in the project. Returns a response to
 * send back when the caller is NOT allowed, or null when they are.
 *
 * Cron routes use the admin client, so they must never be callable by the
 * public.
 */
export function rejectUnlessCron(request: Request): NextResponse | null {
  const secret = serverEnv.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not set" },
      { status: 503 },
    );
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  // Constant-time comparison: response time must not reveal the secret.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
