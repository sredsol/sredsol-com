#!/usr/bin/env bash
# Rehearses losing content: backs a site up to a real S3 server, deletes its
# articles, restores the backup and checks that they are back.
# Usage: scripts/smoke-backup.sh <image>
set -euo pipefail

image="${1:?usage: smoke-backup.sh <image>}"
name="sredsol-backup-$$"
s3="$name-s3"

cleanup() {
  docker rm -f "$name" "$s3" >/dev/null 2>&1 || true
  docker volume rm "$name-data" >/dev/null 2>&1 || true
  docker network rm "$name" >/dev/null 2>&1 || true
}
trap cleanup EXIT

fail() {
  echo "$1" >&2
  docker logs "$name" 2>&1 | tail -n 30 >&2
  exit 1
}

# Test-only keys for a server that exists for a minute on a private network.
docker network create "$name" >/dev/null
docker run -d --name "$s3" --network "$name" --tmpfs /data:mode=1777 \
  -e RUSTFS_ACCESS_KEY=smoke-access -e RUSTFS_SECRET_KEY=smoke-secret-key \
  rustfs/rustfs:1.0.0 >/dev/null
env_args=(
  -e "S3_ENDPOINT=http://$s3:9000" -e S3_BUCKET=media
  -e S3_ACCESS_KEY_ID=smoke-access -e S3_SECRET_ACCESS_KEY=smoke-secret-key
  -e S3_REGION=us-east-1 -e BACKUP_S3_BUCKET=backups
  -e SITE_URL=https://smoke.test
)
docker run --rm --network "$name" "${env_args[@]}" --entrypoint node "$image" -e '
  const { S3Client, CreateBucketCommand } = require("@aws-sdk/client-s3");
  const e = process.env;
  const client = new S3Client({ endpoint: e.S3_ENDPOINT, region: e.S3_REGION, forcePathStyle: true,
    credentials: { accessKeyId: e.S3_ACCESS_KEY_ID, secretAccessKey: e.S3_SECRET_ACCESS_KEY } });
  (async () => {
    for (let tries = 0; ; tries++) {
      try { await client.send(new CreateBucketCommand({ Bucket: "backups" })); return; }
      catch (error) { if (tries > 30) throw error; await new Promise((r) => setTimeout(r, 1000)); }
    }
  })();
' || fail "The test S3 server did not start"

check() { docker exec "$name" node -e 'fetch("http://127.0.0.1:4321" + process.argv[1]).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))' "$1"; }
wait_for() {
  for _ in $(seq 1 80); do
    if check "$1"; then return; fi
    sleep 0.5
  done
  fail "$1 did not become healthy"
}
query() {
  docker exec "$name" node -e '
    const db = require("better-sqlite3")("/app/data/emdash.db");
    const sql = process.argv[1];
    if (sql.startsWith("SELECT")) console.log(db.prepare(sql).pluck().get());
    else console.log(db.prepare(sql).run().changes);
  ' "$1"
}

docker run -d --name "$name" --network "$name" -v "$name-data:/app/data" "${env_args[@]}" "$image" >/dev/null
wait_for /healthz
wait_for /healthz/backup # the first backup runs at the start

pages="$(query 'SELECT count(*) FROM ec_pages')"
[ "$pages" -gt 0 ] || fail "There is nothing to lose"
backup="$(docker exec "$name" node scripts/backup.mjs list | tail -n 1)"
[ -n "$backup" ] || fail "No backup was listed"
query 'DELETE FROM ec_pages' >/dev/null
[ "$(query 'SELECT count(*) FROM ec_pages')" = 0 ] || fail "The pages were not deleted"

docker exec "$name" node scripts/backup.mjs restore "$backup" || fail "The restore failed"
docker restart "$name" >/dev/null
wait_for /healthz
[ "$(query 'SELECT count(*) FROM ec_pages')" = "$pages" ] || fail "The pages did not come back"
docker exec "$name" sh -c 'ls /app/data/emdash-before-restore-*.db' >/dev/null || fail "The replaced database was not kept"
# A later backup by the server must still work after people ran commands as root.
docker exec "$name" node scripts/backup.mjs now >/dev/null || fail "A backup by hand failed"
docker exec -u node "$name" node scripts/backup.mjs now >/dev/null || fail "The server can't back up any more"
echo "OK: backed up, lost $pages pages, restored them from $backup"
