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

start() {
  docker run -d --name "$name" -p 127.0.0.1::4321 -v "$volume:/app/data" "$image" >/dev/null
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

start
for path in / /explorations /thinking /company /contact /_emdash/admin; do
  code="$(curl -s -m 15 -o /dev/null -w '%{http_code}' "$base$path")"
  echo "$code $path"
  case "$code" in 200 | 302) ;; *) echo "Unexpected status" >&2; exit 1 ;; esac
done

posts="$(in_db 'SELECT count(*) FROM ec_posts')"
[ "$posts" -gt 0 ] || { echo "Fresh volume was not seeded" >&2; exit 1; }
in_db 'CREATE TABLE smoke_marker (id INTEGER); INSERT INTO smoke_marker VALUES (42);'

docker stop "$name" >/dev/null
docker rm "$name" >/dev/null
start
[ "$(in_db 'SELECT id FROM smoke_marker')" = 42 ] || { echo "Data lost on redeploy" >&2; exit 1; }
[ "$(in_db 'SELECT count(*) FROM ec_posts')" = "$posts" ] || { echo "Content changed on redeploy" >&2; exit 1; }
echo "OK: seeded, serving, and data survived a redeploy"
