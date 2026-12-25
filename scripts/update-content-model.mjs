/**
 * Brings a database up to the collections and fields in seed/seed.json, and
 * loads the first studios from seed/studios.json and the draft programmes from
 * seed/programmes.json. The container runs this at every start; it does nothing
 * when the database is current.
 *
 *   pnpm update-content-model            # shows what would change
 *   pnpm update-content-model --apply    # backs up, then changes it
 *
 * It adds collections, fields, the first studios and draft programmes. It never edits or removes
 * content or fields that are already there.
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
const needsStudios = isEmpty("explorations");
const needsProgrammes = isEmpty("programmes");

if (missing.length === 0 && !needsStudios && !needsProgrammes) {
  console.log("Content model is up to date.");
  db.close();
  process.exit(0);
}
if (missing.length > 0) console.log(`Fields to add: ${missing.join(", ")}`);
if (needsStudios) console.log("Studios to add: all in seed/studios.json");
if (needsProgrammes)
  console.log("Draft programmes to add: all in seed/programmes.json");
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

function idsBySlug(table) {
  const reader = new Database(dbPath, { readonly: true });
  const rows = reader
    .prepare(`SELECT slug, id FROM ${table} WHERE deleted_at IS NULL`)
    .all();
  reader.close();
  return new Map(rows.map(({ slug, id }) => [slug, id]));
}

try {
  if (missing.length > 0) {
    // Only collections that lack a field, so other admin changes stay as they are.
    const affected = new Set(missing.map((name) => name.split(".")[0]));
    runSeed(
      "schema",
      {
        relations: seed.relations,
        collections: seed.collections.filter(({ slug }) => affected.has(slug)),
      },
      "update",
    );
  }
  if (needsStudios) {
    // Links name other entries by slug, and studios can name each other, so
    // create the studios first and add the links once all of them have ids.
    const strip = ({ companion, related_articles, ...data }) => data;
    runSeed(
      "studios",
      {
        content: {
          explorations: studios.map((s) => ({ ...s, data: strip(s.data) })),
        },
      },
      "skip",
    );
    const studioIds = idsBySlug("ec_explorations");
    const articleIds = idsBySlug("ec_posts");
    const linked = studios.map((studio) => ({
      ...studio,
      data: {
        ...studio.data,
        companion: studioIds.get(studio.data.companion),
        // Skips articles that have been deleted.
        related_articles: studio.data.related_articles
          .map((slug) => articleIds.get(slug))
          .filter(Boolean),
      },
    }));
    runSeed("links", { content: { explorations: linked } }, "update");
  }
  if (needsProgrammes) {
    runSeed("programmes", { content: { programmes } }, "skip");
  }
} catch (error) {
  console.error(`Update failed. The database before it is at ${backup}`);
  throw error;
} finally {
  rmSync(work, { recursive: true, force: true });
}
console.log("Content model updated.");
