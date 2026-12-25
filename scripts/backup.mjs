/**
 * Backs up the whole database, accounts included, to a private S3 bucket, and
 * restores it. The container runs `watch`; people run the others:
 *
 *   pnpm backup now              # back up once
 *   pnpm backup list             # list the backups, newest last
 *   pnpm backup restore <name>   # check a backup and use it at the next restart
 *
 * Keeps every backup from the last 48 hours, then the last one of each day for
 * 30 days. Media files are not included; they live in the media bucket.
 */
import {
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import Database from "better-sqlite3";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
// A little under an hour, because the clock is only checked every five minutes.
const EVERY = 55 * MINUTE;
const NAME = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z\.db\.gz$/;

export const nameFor = (date) =>
  `${date.toISOString().slice(0, 19).replaceAll(":", "-")}Z.db.gz`;

const timeOf = (name) =>
  Date.parse(name.slice(0, 20).replace(/T(\d\d)-(\d\d)-(\d\d)Z/, "T$1:$2:$3Z"));

/** Names that are too old to keep. The newest backup always stays. */
export function expired(names, now) {
  const known = names.filter((name) => NAME.test(name)).sort();
  const lastOfDay = new Map(known.map((name) => [name.slice(0, 10), name]));
  return known.filter((name) => {
    const age = now - timeOf(name);
    if (name === known.at(-1) || age <= 2 * DAY) return false;
    return age > 30 * DAY || lastOfDay.get(name.slice(0, 10)) !== name;
  });
}

/** Settings, or a sentence that says why backups can't run. */
export function readSettings(env) {
  const bucket = env.BACKUP_S3_BUCKET;
  if (!bucket) return "BACKUP_S3_BUCKET is not set.";
  // Anyone can read the media bucket's files through the website.
  if (bucket === env.S3_BUCKET) {
    return "BACKUP_S3_BUCKET must not be the media bucket: its files are public.";
  }
  const endpoint = env.BACKUP_S3_ENDPOINT || env.S3_ENDPOINT;
  const accessKeyId = env.BACKUP_S3_ACCESS_KEY_ID || env.S3_ACCESS_KEY_ID;
  const secretAccessKey =
    env.BACKUP_S3_SECRET_ACCESS_KEY || env.S3_SECRET_ACCESS_KEY;
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    return "The endpoint or keys for the backup bucket are missing.";
  }
  // Staging and production may share a bucket without mixing.
  const host = URL.canParse(env.SITE_URL ?? "")
    ? new URL(env.SITE_URL).hostname
    : "website";
  return { bucket, endpoint, accessKeyId, secretAccessKey, prefix: `${host}/` };
}

const dbPath = (process.env.DATABASE_URL || "file:./data/emdash.db").replace(
  /^file:/,
  "",
);
const statePath = join(dirname(dbPath), "backup-state.json");

function connect(settings) {
  const { endpoint, accessKeyId, secretAccessKey } = settings;
  return new S3Client({
    endpoint,
    region: process.env.BACKUP_S3_REGION || process.env.S3_REGION || "auto",
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
    requestHandler: { connectionTimeout: 10_000, requestTimeout: 120_000 },
  });
}

async function list(client, { bucket, prefix }) {
  const names = [];
  let ContinuationToken;
  do {
    const page = await client.send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken }),
    );
    for (const { Key } of page.Contents ?? []) names.push(Key.slice(prefix.length));
    ContinuationToken = page.NextContinuationToken;
  } while (ContinuationToken);
  return names.filter((name) => NAME.test(name)).sort();
}

/** Throws unless the file is a sound EmDash database. */
function check(file) {
  const db = new Database(file, { readonly: true });
  try {
    const result = db.pragma("integrity_check", { simple: true });
    if (result !== "ok") throw new Error(`The database is damaged: ${result}`);
    return db.prepare("SELECT count(*) FROM ec_pages").pluck().get();
  } finally {
    db.close();
  }
}

async function withFolder(run) {
  const folder = mkdtempSync(join(tmpdir(), "backup-"));
  try {
    return await run(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

async function backUp(client, settings) {
  const { bucket, prefix } = settings;
  return withFolder(async (folder) => {
    const file = join(folder, "copy.db");
    // SQLite's own backup, so the copy is whole even while people edit.
    const db = new Database(dbPath, { readonly: true, fileMustExist: true });
    try {
      await db.backup(file);
    } finally {
      db.close();
    }
    check(file);
    const Body = gzipSync(readFileSync(file));
    const name = nameFor(new Date());
    const Key = prefix + name;
    await client.send(new PutObjectCommand({ Bucket: bucket, Key, Body }));
    const { ContentLength } = await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key }),
    );
    if (ContentLength !== Body.length) throw new Error("The upload is incomplete.");

    const old = expired(await list(client, settings), Date.now());
    if (old.length > 0) {
      const { Errors = [] } = await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: old.map((item) => ({ Key: prefix + item })) },
        }),
      );
      if (Errors.length > 0) {
        console.warn(`[backup] ${Errors.length} old backups could not be deleted.`);
      }
    }
    // Read by /healthz/backup. Renamed into place, so that it also works after
    // someone ran a backup as root.
    writeFileSync(`${statePath}.new`, JSON.stringify({ lastSuccess: new Date().toISOString() }));
    renameSync(`${statePath}.new`, statePath);
    console.log(`[backup] Saved ${name} (${Math.round(Body.length / 1024)} KB)`);
  });
}

function lastSuccess() {
  try {
    return Date.parse(JSON.parse(readFileSync(statePath, "utf8")).lastSuccess) || 0;
  } catch {
    return 0;
  }
}

async function watch(client, settings) {
  for (;;) {
    if (Date.now() - lastSuccess() >= EVERY) {
      try {
        await backUp(client, settings);
      } catch (error) {
        console.error("[backup] Failed; trying again in five minutes:", error);
      }
    }
    await sleep(5 * MINUTE);
  }
}

async function restore(client, settings, name) {
  if (!NAME.test(name ?? "")) {
    throw new Error('Give the name of a backup from "pnpm backup list".');
  }
  const { Body } = await client.send(
    new GetObjectCommand({ Bucket: settings.bucket, Key: settings.prefix + name }),
  );
  // Beside the database, so the final rename can't stop halfway.
  const file = join(dirname(dbPath), "restore-download.db");
  try {
    writeFileSync(file, gunzipSync(await Body.transformToByteArray()));
    const pages = check(file);
    // docker-entrypoint.sh swaps it in: a running server must not lose its file.
    renameSync(file, join(dirname(dbPath), "restore.db"));
    console.log(`Checked ${name}: sound, with ${pages} pages.`);
    console.log("Restart the service to use it. The current database is kept.");
  } finally {
    for (const suffix of ["", "-wal", "-shm"]) rmSync(file + suffix, { force: true });
  }
}

async function main([command, name]) {
  const settings = readSettings(process.env);
  if (typeof settings === "string") {
    console.error(`[backup] Backups are OFF. ${settings}`);
    process.exitCode = command === "watch" ? 0 : 1;
    return;
  }
  const client = connect(settings);
  if (command === "now") await backUp(client, settings);
  else if (command === "list") {
    for (const item of await list(client, settings)) console.log(item);
  } else if (command === "restore") await restore(client, settings, name);
  else if (command === "watch") await watch(client, settings);
  else {
    console.error("Usage: pnpm backup now | list | restore <name>");
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
