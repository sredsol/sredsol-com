#!/usr/bin/env bash
# Starts the image on an empty volume, checks key pages, then replaces the
# container (as a redeploy does) and checks that the data survived.
# Usage: scripts/smoke-docker.sh <image>
set -euo pipefail

image="${1:?usage: smoke-docker.sh <image>}"
name="sredsol-smoke-$$"
volume="$name-data"

cleanup() {
  docker rm -f "$name" >/dev/null 2>&1 || true
  docker volume rm "$volume" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# Production builds need R2 settings to start the CMS. Nothing here reads media,
# so placeholders are enough.
start() {
  docker run -d --name "$name" -p 127.0.0.1::4321 -v "$volume:/app/data" \
    -e S3_ENDPOINT=http://127.0.0.1:9 -e S3_BUCKET=placeholder \
    -e S3_ACCESS_KEY_ID=placeholder -e S3_SECRET_ACCESS_KEY=placeholder \
    "$image" >/dev/null
  base="http://$(docker port "$name" 4321/tcp | head -n 1)"
  for _ in $(seq 1 60); do
    if curl -fs -m 5 -o /dev/null "$base/"; then return; fi
    sleep 0.5
  done
  echo "Server did not become ready" >&2
  docker logs "$name" >&2
  exit 1
}

in_db() {
  docker exec "$name" node -e '
    const db = require("better-sqlite3")("/app/data/emdash.db");
    const sql = process.argv[1];
    if (sql.startsWith("SELECT")) console.log(db.prepare(sql).pluck().get());
    else db.exec(sql);
  ' "$1"
}

# Pages still return 200 when the CMS fails to start, so check the log and content.
check_cms() {
  if docker logs "$name" 2>&1 | grep "runtime init failed"; then
    echo "The CMS did not start" >&2
    exit 1
  fi
  html="$(curl -fs -m 15 "$base/privacy")"
  case "$html" in
    *"What the site stores in your browser"*) ;;
    *) echo "CMS content is missing from /privacy" >&2; exit 1 ;;
  esac
}

start
for path in / /learning-os /studios /for-schools /research /company /contact /_emdash/admin; do
  code="$(curl -s -m 15 -o /dev/null -w '%{http_code}' "$base$path")"
  echo "$code $path"
  case "$code" in 200 | 302) ;; *) echo "Unexpected status" >&2; exit 1 ;; esac
done

posts="$(in_db 'SELECT count(*) FROM ec_posts')"
[ "$posts" -gt 0 ] || { echo "Fresh volume was not seeded" >&2; exit 1; }
check_cms

# Social images need the fonts installed in the image; without them the text is
# missing and two different pages give the same picture.
home="$(curl -fs -m 15 "$base/og/home.png" | cksum)"
studios="$(curl -fs -m 15 "$base/og/studios.png" | cksum)"
[ "$home" != "$studios" ] || { echo "Social images have no text" >&2; exit 1; }

if docker run --rm -e DATABASE_URL=file:/elsewhere.db "$image" >/dev/null 2>&1; then
  echo "The image accepted a database path it would ignore" >&2
  exit 1
fi
in_db 'CREATE TABLE smoke_marker (id INTEGER); INSERT INTO smoke_marker VALUES (42);'

[ "$(curl -s -m 15 "$base/healthz")" = ok ] || { echo "/healthz is not ok" >&2; exit 1; }
[ "$(docker exec "$name" stat -c %U /proc/1)" = node ] || { echo "The server runs as root" >&2; exit 1; }
# Volumes from older images belong to root.
docker exec "$name" chown -R root:root /app/data

docker stop "$name" >/dev/null
docker rm "$name" >/dev/null
start
[ "$(in_db 'SELECT id FROM smoke_marker')" = 42 ] || { echo "Data lost on redeploy" >&2; exit 1; }
[ "$(in_db 'SELECT count(*) FROM ec_posts')" = "$posts" ] || { echo "Content changed on redeploy" >&2; exit 1; }
check_cms

# Without media settings the CMS can't start. Pages still load, so only the
# health check can tell.
docker rm -f "$name" >/dev/null
docker run -d --name "$name" -p 127.0.0.1::4321 -v "$volume:/app/data" "$image" >/dev/null
base="http://$(docker port "$name" 4321/tcp | head -n 1)"
code=000
for _ in $(seq 1 60); do
  code="$(curl -s -m 5 -o /dev/null -w '%{http_code}' "$base/healthz" || true)"
  [ "$code" = 000 ] || break
  sleep 0.5
done
[ "$code" = 503 ] || { echo "/healthz said $code while the CMS was down" >&2; exit 1; }
echo "OK: seeded, serving, and data survived a redeploy"
