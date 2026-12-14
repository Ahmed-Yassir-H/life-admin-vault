import { NextResponse } from "next/server";

import { runDailyJob } from "@/features/reminders/run-daily-job";
import { rejectUnlessCron } from "@/lib/security/cron-auth";

// Vercel Hobby allows functions to run for up to 60 seconds.
export const maxDuration = 60;

/** Called once a day by Vercel Cron (see vercel.json). */
export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;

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
