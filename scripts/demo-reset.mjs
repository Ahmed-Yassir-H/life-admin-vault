/**
 * Rebuilds the demo account now, by calling the app's own cron route.
 * The dev server (or the deployed site) must be running.
 *
 *   npm run demo:reset                        local Supabase only
 *   npm run demo:reset -- --target=<ref> --url=https://your-site.app
 *
 * Guard (Dev Pattern "Destructive script guard"): if .env.local points at a
 * hosted Supabase project, you must name that project with --target=<ref>,
 * so a wrong env file can never reset the demo in a database you did not mean.
 * The reset itself only ever deletes accounts marked as demo accounts.
 */
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const arg = (name) =>
  (args.find((a) => a.startsWith(`--${name}=`)) ?? "").slice(name.length + 3);

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => [
      line.slice(0, line.indexOf("=")),
      line.slice(line.indexOf("=") + 1),
    ]),
);

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secret = env.CRON_SECRET ?? "";
if (!supabaseUrl || !secret) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or CRON_SECRET in .env.local",
  );
  process.exit(1);
}

const host = new URL(supabaseUrl).hostname;
const isLocal = host === "127.0.0.1" || host === "localhost";
const projectRef = host.split(".")[0];
if (!isLocal && arg("target") !== projectRef) {
  console.error(
    `Refusing to run: .env.local points at the hosted Supabase project "${projectRef}".\n` +
      `If you really mean that project, re-run with --target=${projectRef}`,
  );
  process.exit(1);
}

const siteUrl =
  arg("url") || env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const response = await fetch(new URL("/api/cron/demo-reset", siteUrl), {
  headers: { Authorization: `Bearer ${secret}` },
}).catch(() => null);

if (!response) {
  console.error(`Could not reach ${siteUrl}. Is the app running?`);
  process.exit(1);
}
const body = await response.json().catch(() => ({}));
console.log(response.status, body);
process.exit(response.ok && body.ok ? 0 : 1);
