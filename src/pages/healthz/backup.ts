import type { APIRoute } from "astro";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/** Backups run hourly; three hours without one needs a person. */
const LIMIT = 3 * 60 * 60 * 1000;

/**
 * Says whether backups are recent. Separate from /healthz, because restarting
 * the site would not fix them. scripts/backup.mjs writes the file.
 */
export const GET: APIRoute = async () => {
  const database = (process.env.DATABASE_URL ?? "./data/emdash.db").replace(
    /^file:/,
    "",
  );
  let last = 0;
  try {
    const file = join(dirname(database), "backup-state.json");
    last = Date.parse(JSON.parse(await readFile(file, "utf8")).lastSuccess) || 0;
  } catch {
    // No backup yet, or backups are not set up.
  }
  const ok = Date.now() - last < LIMIT;
  return new Response(ok ? "ok\n" : "no recent backup\n", {
    status: ok ? 200 : 503,
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
  });
};
