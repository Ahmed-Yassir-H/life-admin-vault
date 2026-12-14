/**
 * Regenerates src/types/database.ts from the local database.
 *
 * Writes to a temporary file first and then swaps it in, so a running dev
 * server never sees a half-written (empty) types file. (A plain `>` redirect
 * empties the file first, which briefly broke every page using the types.)
 */
import { execFileSync } from "node:child_process";
import { renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import * as prettier from "prettier";

const target = join(process.cwd(), "src", "types", "database.ts");
const temp = `${target}.tmp`;

const generated = execFileSync(
  "npx",
  ["supabase", "gen", "types", "typescript", "--local"],
  { encoding: "utf8", shell: process.platform === "win32" },
);
const formatted = await prettier.format(generated, {
  ...(await prettier.resolveConfig(target)),
  filepath: target,
});

writeFileSync(temp, formatted);
renameSync(temp, target);
console.log("Updated src/types/database.ts");
