#!/usr/bin/env bash
# =============================================================================
# scripts/restore.sh
# Restore a backup pair created by scripts/backup.sh.
#
# Usage:
#   bash scripts/restore.sh 20261221-030000       # pick a timestamp
#   bash scripts/restore.sh latest                # most recent pair
#
# DESTRUCTIVE: this drops the current DB contents and replaces the uploads
# volume. Asks for confirmation before each step unless FORCE=1.
# =============================================================================

set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"  # repo root

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.dev.yml}"
PG_SERVICE="${PG_SERVICE:-postgres}"
PG_DB="${PG_DB:-catadoption}"
PG_USER="${PG_USER:-directus}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
FORCE="${FORCE:-0}"

if [ "${1:-}" = "" ]; then
  echo "Usage: bash scripts/restore.sh <timestamp|latest>"
  echo ""
  echo "Available backups:"
  ls -1 "$BACKUP_DIR"/db-*.sql.gz 2>/dev/null \
    | sed -E 's|.*/db-(.*)\.sql\.gz|   \1|' | sort -r | head -20
  exit 1
fi

STAMP="$1"
if [ "$STAMP" = "latest" ]; then
  STAMP=$(ls -1 "$BACKUP_DIR"/db-*.sql.gz 2>/dev/null \
    | sed -E 's|.*/db-(.*)\.sql\.gz|\1|' | sort -r | head -1)
  [ -z "$STAMP" ] && { echo "❌ No backups found in $BACKUP_DIR"; exit 1; }
  echo "Using latest backup: $STAMP"
fi

DB_FILE="$BACKUP_DIR/db-$STAMP.sql.gz"
UPLOADS_FILE="$BACKUP_DIR/uploads-$STAMP.tar.gz"

[ -f "$DB_FILE" ]      || { echo "❌ Missing $DB_FILE"; exit 1; }
[ -f "$UPLOADS_FILE" ] || { echo "❌ Missing $UPLOADS_FILE"; exit 1; }

confirm() {
  [ "$FORCE" = "1" ] && return 0
  read -rp "$1 [y/N] " yn
  case "$yn" in [Yy]*) return 0;; *) echo "Cancelled."; exit 1;; esac
}

echo ""
echo "⚠️  About to restore backup $STAMP — this will OVERWRITE current data."
confirm "Continue?"

# ── 1. Restore database ─────────────────────────────────────────────────────
echo ""
echo "── 1/2 Restoring database from $DB_FILE"
# Drop + recreate schema, then stream the dump in. `psql -1` wraps in a
# single transaction so a failing statement aborts the whole restore.
gunzip -c "$DB_FILE" \
  | docker compose -f "$COMPOSE_FILE" exec -T "$PG_SERVICE" \
      psql -U "$PG_USER" -d "$PG_DB" -v ON_ERROR_STOP=1 -1
echo "   ✓ DB restored"

# ── 2. Restore uploads ──────────────────────────────────────────────────────
echo ""
echo "── 2/2 Restoring uploads volume"

if [ -z "${UPLOADS_VOLUME:-}" ]; then
  UPLOADS_VOLUME=$(docker volume ls --format '{{.Name}}' | grep -E 'directus_(dev_)?uploads$' | head -1)
fi
[ -z "$UPLOADS_VOLUME" ] && { echo "❌ Could not find uploads volume"; exit 1; }

confirm "Wipe current contents of volume $UPLOADS_VOLUME before restoring?"

# Clear + extract from inside an alpine container, same pattern as backup.sh.
docker run --rm \
  -v "$UPLOADS_VOLUME":/data \
  -v "$(pwd)/$BACKUP_DIR":/backup:ro \
  alpine sh -c "rm -rf /data/* /data/.[!.]* 2>/dev/null; tar -xzf /backup/uploads-$STAMP.tar.gz -C /data"
echo "   ✓ Uploads restored"

echo ""
echo "✅ Restore complete."
echo "   Restart Directus to flush its schema cache:"
echo "     docker compose -f $COMPOSE_FILE restart directus"
