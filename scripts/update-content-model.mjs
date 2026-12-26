/**
 * Brings a database up to the collections and fields in seed/seed.json, and
 * loads the studios from seed/studios.json, the main pages from seed/seed.json
 * and the draft programmes from seed/programmes.json. The container runs this at
 * every start; it does nothing when the database is current.
 *
 *   pnpm update-content-model            # shows what would change
 *   pnpm update-content-model --apply    # backs up, then changes it
 *
 * It never edits or removes content or fields that are already there, with one
 * exception: a published service that still has its first starter summary gets
 * the text from seed/programmes.json. It also renames the collection that held
 * the first studios, which the site no longer shows, and turns on the Preview
 * button where seed/seed.json has it.
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const apply = process.argv.includes("--apply");
const root = fileURLToPath(new URL("..", import.meta.url));
const seed = JSON.parse(readFileSync(join(root, "seed/seed.json"), "utf8"));
const studios = JSON.parse(
  readFileSync(join(root, "seed/studios.json"), "utf8"),
);
const programmes = JSON.parse(
  readFileSync(join(root, "seed/programmes.json"), "utf8"),
);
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

const present = new Set(
  db
    .prepare(
      `SELECT c.slug || '.' || f.slug FROM _emdash_fields f
       JOIN _emdash_collections c ON c.id = f.collection_id`,
    )
    .pluck()
    .all(),
);
const missing = seed.collections.flatMap((collection) =>
  collection.fields
    .map((field) => `${collection.slug}.${field.slug}`)
    .filter((name) => !present.has(name)),
);
// Counts trashed entries too, so deleting one never brings it back.
const isEmpty = (collection) =>
  !present.has(`${collection}.title`) ||
  db.prepare(`SELECT count(*) FROM ec_${collection}`).pluck().get() === 0;
const needsStudios = isEmpty("studios");
const needsProgrammes = isEmpty("programmes");
// Starter summaries that described other services than SREDSOL offers. An entry
// an editor has given a summary of its own never matches.
const starterSummaries = {
  "professional-support":
    "Help with planning, building and running computational and physical learning systems.",
  "teacher-development":
    "Workshops for teachers who want to use simulation, measurement and physical computing in their lessons.",
};
const isStarter = needsProgrammes
  ? null
  : db
      .prepare(
        `SELECT count(*) FROM ec_programmes WHERE slug = ? AND description = ?
         AND status = 'published' AND deleted_at IS NULL`,
      )
      .pluck();
const starterProgrammes = programmes
  .filter(({ slug }) => isStarter?.get(slug, starterSummaries[slug] ?? null))
  .map((programme) => ({ ...programme, status: "published" }));
const countPage = db
  .prepare("SELECT count(*) FROM ec_pages WHERE slug = ?")
  .pluck();
const newPages = seed.content.pages.filter(
  ({ slug }) =>
    [
      "studios",
      "learning-os",
      "for-schools",
      "technology",
      "company",
      "partnerships",
      "student-work",
      "upcoming",
    ].includes(slug) &&
    countPage.get(slug) === 0,
);
// The first studios had their own pages. Their entries stay, but the site no
// longer shows them, so the admin must not call them "Studios" as well.
const oldStudios = db
  .prepare(
    `SELECT count(*) FROM _emdash_collections
     WHERE slug = 'explorations' AND label = 'Studios'`,
  )
  .pluck()
  .get();
const supportsOf = db
  .prepare("SELECT supports FROM _emdash_collections WHERE slug = ?")
  .pluck();
const needsPreview = seed.collections
  .filter(({ supports }) => supports.includes("preview"))
  .map(({ slug }) => ({ slug, now: JSON.parse(supportsOf.get(slug) ?? "null") }))
  .filter(({ now }) => now && !now.includes("preview"));

if (
  missing.length === 0 &&
  !needsStudios &&
  !needsProgrammes &&
  starterProgrammes.length === 0 &&
  newPages.length === 0 &&
  needsPreview.length === 0 &&
  !oldStudios
) {
  console.log("Content model is up to date.");
  db.close();
  process.exit(0);
}
if (missing.length > 0) console.log(`Fields to add: ${missing.join(", ")}`);
if (needsStudios) console.log("Studios to add: all in seed/studios.json");
if (newPages.length > 0)
  console.log(`Pages to add: ${newPages.map(({ slug }) => slug).join(", ")}`);
if (needsPreview.length > 0)
  console.log(
    `Preview to turn on: ${needsPreview.map(({ slug }) => slug).join(", ")}`,
  );
if (oldStudios)
  console.log('Collection "explorations" to rename: "Old studios (not shown)"');
if (needsProgrammes)
  console.log("Draft programmes to add: all in seed/programmes.json");
if (starterProgrammes.length > 0)
  console.log(
    `Starter text to replace: ${starterProgrammes.map(({ slug }) => slug).join(", ")}`,
  );
if (!apply) {
  db.close();
  console.log("\nNothing changed. Run again with --apply to make the changes.");
  process.exit(0);
}

const backup = join(
  dirname(dbPath),
  `emdash-before-content-model-${Date.now()}.db`,
);
await db.backup(backup);
console.log(`Backup: ${backup}`);

if (oldStudios) {
  db.prepare(
    `UPDATE _emdash_collections SET label = 'Old studios (not shown)'
     WHERE slug = 'explorations'`,
  ).run();
}
for (const { slug, now } of needsPreview) {
  db.prepare("UPDATE _emdash_collections SET supports = ? WHERE slug = ?").run(
    JSON.stringify([...now, "preview"]),
    slug,
  );
}
db.close();

const work = mkdtempSync(join(tmpdir(), "content-model-"));
function runSeed(name, content, onConflict) {
  const file = join(work, `${name}.json`);
  writeFileSync(file, JSON.stringify({ version: "1", ...content }));
  execFileSync(
    process.execPath,
    [
      join(root, "node_modules/emdash/dist/cli/index.mjs"),
      "seed",
      file,
      "--database",
      dbPath,
      "--uploads-dir",
      join(dirname(dbPath), "uploads"),
      "--on-conflict",
      onConflict,
    ],
    { stdio: "inherit" },
  );
}

try {
  if (missing.length > 0) {
    // Only collections that lack a field, so other admin changes stay as they are.
    const affected = new Set(missing.map((name) => name.split(".")[0]));
    runSeed(
      "schema",
      {
        collections: seed.collections.filter(({ slug }) => affected.has(slug)),
      },
      "update",
    );
  }
  if (needsStudios) runSeed("studios", { content: { studios } }, "skip");
  if (newPages.length > 0) {
    runSeed("pages", { content: { pages: newPages } }, "skip");
  }
  if (needsProgrammes) {
    runSeed("programmes", { content: { programmes } }, "skip");
  }
  if (starterProgrammes.length > 0) {
    // The CMS keeps the replaced text among the entry's revisions.
    runSeed(
      "starter-programmes",
      { content: { programmes: starterProgrammes } },
      "update",
    );
  }
} catch (error) {
  console.error(`Update failed. The database before it is at ${backup}`);
  throw error;
} finally {
  rmSync(work, { recursive: true, force: true });
}
console.log("Content model updated.");
