import { NextResponse } from "next/server";

import { resetDemo } from "@/features/demo/reset-demo";
import { serverEnv } from "@/lib/env/server";
import { rejectUnlessCron } from "@/lib/security/cron-auth";

export const maxDuration = 60;

/**
 * Rebuilds the shared demo account every night (see vercel.json), so
 * whatever visitors changed during the day is gone by morning.
 */
export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;

  if (!serverEnv.DEMO_EMAIL) {
    return NextResponse.json({ ok: true, skipped: "DEMO_EMAIL is not set" });
  }

  const started = Date.now();
  try {
    const summary = await resetDemo();
    console.info("[cron] demo reset finished", {
      documents: summary.documents,
      ms: Date.now() - started,
    });
    return NextResponse.json({ ok: true, documents: summary.documents });
  } catch (error) {
    console.error("[cron] demo reset failed", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
