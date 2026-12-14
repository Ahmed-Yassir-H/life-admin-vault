import { type NextRequest, NextResponse } from "next/server";

import { unsubscribeUser } from "@/features/reminders/unsubscribe";

/**
 * One-click unsubscribe (RFC 8058). Gmail and Outlook show an "Unsubscribe"
 * button that POSTs here using the List-Unsubscribe header in our emails.
 *
 * Only POST changes anything: email security scanners open GET links
 * automatically, and must never unsubscribe people by doing so.
 */
export async function POST(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const result = await unsubscribeUser(
    searchParams.get("u") ?? "",
    searchParams.get("t") ?? "",
  );
  return new NextResponse(null, {
    status: result === "done" ? 200 : result === "invalid" ? 400 : 500,
  });
}

/** A person clicking the link lands on the page with a confirm button. */
export function GET(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/unsubscribe";
  return NextResponse.redirect(url);
}
