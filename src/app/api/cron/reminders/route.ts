import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { runDailyJob } from "@/features/reminders/run-daily-job";
import { serverEnv } from "@/lib/env/server";

// Vercel Hobby allows functions to run for up to 60 seconds.
export const maxDuration = 60;

/**
 * Called once a day by Vercel Cron (see vercel.json). Vercel sends
 * "Authorization: Bearer <CRON_SECRET>" automatically when CRON_SECRET is set
 * in the project. Anyone else gets 401: this endpoint uses the admin client,
 * so it must never be callable by the public.
 */
export async function GET(request: Request) {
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

  const started = Date.now();
  try {
    const summary = await runDailyJob();
    console.info("[cron] reminders finished", {
      ...summary,
      ms: Date.now() - started,
    });
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    console.error("[cron] reminders failed", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
