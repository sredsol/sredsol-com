/**
 * Replaces the starter template's posts and pages in an existing database with
 * the content in seed/seed.json. Fresh databases never contain them.
 *
 *   pnpm remove-template-content            # shows what would change
 *   pnpm remove-template-content --apply    # backs up, then changes it
 *
 * Only untouched template entries are removed; anything edited in the admin is
 * reported and kept. Restart the app afterwards.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const TEMPLATE = {
  posts: {
    welcome: "Welcome to the Blog",
    "getting-started": "Getting Started with Astro + EmDash",
    "seo-multilingual": "Optimizing SEO for Multilingual Websites",
  },
  pages: {
    about: "About Us",
    pricing: "Pricing",
    contact: "Contact",
    privacy: "Privacy Policy",
    terms: "Terms & Conditions",
  },
};
// The seeder inserts (1) and publishes (2); any later edit raises the version.
const SEEDED_VERSION = 2;

const apply = process.argv.includes("--apply");
const root = fileURLToPath(new URL("..", import.meta.url));
const dbPath = (process.env.DATABASE_URL ?? "file:./data/emdash.db").replace(
  /^file:/,
  "",
);
if (!existsSync(dbPath)) {
  console.error(`No database at ${dbPath}`);
  process.exit(1);
}

const db = new Database(dbPath);
db.pragma("busy_timeout = 5000");

const untouched = [];
for (const [collection, entries] of Object.entries(TEMPLATE)) {
  for (const [slug, title] of Object.entries(entries)) {
    const row = db
      .prepare(
        `SELECT id, title, version, draft_revision_id AS draft
         FROM ec_${collection} WHERE slug = ? AND deleted_at IS NULL`,
      )
      .get(slug);
    // A different title means it is not the template's entry.
    if (!row || row.title !== title) continue;
    if (row.version > SEEDED_VERSION || row.draft) {
      console.log(`keep    ${collection}/${slug} (edited; review it by hand)`);
    } else {
      console.log(`remove  ${collection}/${slug}`);
      untouched.push({ collection, id: row.id, slug });
    }
  }
}

if (!apply) {
  db.close();
  console.log("\nNothing changed. Run again with --apply to make the changes.");
  process.exit(0);
}

const backup = join(
  dirname(dbPath),
  `emdash-before-template-removal-${Date.now()}.db`,
);
await db.backup(backup);
console.log(`\nBackup: ${backup}`);

db.transaction(() => {
  for (const { collection, id, slug } of untouched) {
    // Moves it to the admin's trash; the new slug frees the old one for reuse.
    db.prepare(
      `UPDATE ec_${collection}
       SET deleted_at = ?, slug = ? WHERE id = ?`,
    ).run(new Date().toISOString(), `template-${slug}`, id);
  }
  db.prepare(
    "UPDATE _emdash_collections SET url_pattern = '/thinking/{slug}' WHERE slug = 'posts'",
  ).run();
})();
db.close();

// Adds what is missing and leaves existing entries alone.
execFileSync(
  process.execPath,
  [
    join(root, "node_modules/emdash/dist/cli/index.mjs"),
    "seed",
    join(root, "seed/seed.json"),
    "--database",
    dbPath,
    "--uploads-dir",
    join(dirname(dbPath), "uploads"),
    "--on-conflict",
    "skip",
  ],
  { stdio: "inherit" },
);
console.log("\nDone. Restart the app.");
