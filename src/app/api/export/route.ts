import { NextResponse } from "next/server";

import {
  buildAccountExport,
  documentsCsv,
  subscriptionsCsv,
} from "@/features/account/export";
import { getCurrentUser } from "@/lib/auth/session";
import { getActiveHousehold } from "@/lib/household";

/**
 * Downloads: /api/export?type=account | documents | subscriptions
 *
 * "account" is everything you can see, as JSON (your right to a copy of your
 * data). The CSV files cover the household you have open, for spreadsheets.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  }

  const type = new URL(request.url).searchParams.get("type") ?? "account";
  const stamp = new Date().toISOString().slice(0, 10);

  try {
    if (type === "account") {
      const data = await buildAccountExport(user);
      return download(
        JSON.stringify(data, null, 2),
        `life-admin-vault-${stamp}.json`,
        "application/json; charset=utf-8",
      );
    }

    if (type === "documents" || type === "subscriptions") {
      const household = await getActiveHousehold();
      const csv =
        type === "documents"
          ? await documentsCsv(household.id, household.today)
          : await subscriptionsCsv(household.id);
      return download(
        csv,
        `${slug(household.name)}-${type}-${stamp}.csv`,
        "text/csv; charset=utf-8",
      );
    }
  } catch (error) {
    console.error("[export] failed", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }

  return NextResponse.json({ error: "Unknown export type" }, { status: 400 });
}

function download(body: string, filename: string, contentType: string) {
  return new NextResponse(body, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      // Personal data: never store it in a shared or browser cache.
      "Cache-Control": "no-store",
    },
  });
}

/** Safe ASCII file name from a household name ("Zoë's home" -> "zoes-home"). */
function slug(name: string) {
  return (
    name
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "household"
  );
}
