#!/bin/sh
set -e

DATA_DIR="/app/data"
DB_FILE="$DATA_DIR/emdash.db"
UPLOADS_DIR="$DATA_DIR/uploads"
EMDASH_CLI="./node_modules/emdash/dist/cli/index.mjs"

# The database path is compiled into the build, so another value here would be
# ignored without a word. Stop instead of running on the wrong database.
case "${DATABASE_URL:-file:$DB_FILE}" in
  "file:$DB_FILE" | "$DB_FILE") ;;
  *)
    echo "[entrypoint] DATABASE_URL is '$DATABASE_URL', but this image always uses file:$DB_FILE." >&2
    echo "[entrypoint] Remove DATABASE_URL or set it to file:$DB_FILE." >&2
    exit 1
    ;;
esac

mkdir -p "$DATA_DIR" "$UPLOADS_DIR"

# Start as root only to take over the volume, whose files may belong to root
# from an older image or a terminal session. Then continue as "node".
if [ "$(id -u)" = 0 ]; then
  chown -R node:node "$DATA_DIR"
  export HOME=/home/node
  exec setpriv --reuid=node --regid=node --init-groups --no-new-privs "$0" "$@"
fi

# Left by `pnpm backup restore`, which has already checked it.
if [ -f "$DATA_DIR/restore.db" ]; then
  if [ -f "$DB_FILE" ]; then
    kept="$DATA_DIR/emdash-before-restore-$(date -u +%Y-%m-%dT%H-%M-%SZ).db"
    # The -wal file can hold the latest edits, so it moves with its database.
    for suffix in -wal -shm ""; do
      [ ! -f "$DB_FILE$suffix" ] || mv "$DB_FILE$suffix" "$kept$suffix"
    done
    echo "[entrypoint] The database before the restore is at $kept"
  fi
  mv "$DATA_DIR/restore.db" "$DB_FILE"
  echo "[entrypoint] Restored the database from a backup"
fi

# A fresh volume gets the first content from seed/seed.json. Every database then
# gets any collections, fields and first studios it lacks, after a backup;
# content that is already there is not touched. If that fails, stop rather than
# serve a site without its studios.
if [ ! -f "$DB_FILE" ]; then
  echo "[entrypoint] No database at $DB_FILE - seeding from seed/seed.json"
  node "$EMDASH_CLI" seed --database "$DB_FILE" --uploads-dir "$UPLOADS_DIR" \
    || echo "[entrypoint] Seed failed (continuing with what is there)"
fi
# Does nothing when the database is current.
node scripts/update-content-model.mjs --apply

# Hourly, beside the server. /healthz/backup reports when backups stop.
node scripts/backup.mjs watch &

exec node ./dist/server/entry.mjs
