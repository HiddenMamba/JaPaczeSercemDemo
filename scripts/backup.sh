#!/usr/bin/env bash
# =============================================================================
# scripts/backup.sh
# Create a full snapshot (database + uploads) of the Directus stack.
#
# Produces TWO files in ./backups/:
#   db-YYYYMMDD-HHMMSS.sql.gz        — gzipped pg_dump of the catadoption DB
#   uploads-YYYYMMDD-HHMMSS.tar.gz   — tarball of the directus_uploads volume
#
# Both filenames share the same timestamp so restore pairs them trivially.
# Restore via scripts/restore.sh (see docs/DEPLOY-VPS.md §6 for details).
#
# Env knobs:
#   COMPOSE_FILE    docker-compose file to use         (default: dev)
#   PG_SERVICE      name of the postgres service       (default: postgres)
#   PG_DB           database name                      (default: catadoption)
#   PG_USER         database user                      (default: directus)
#   UPLOADS_VOLUME  name of the uploads docker volume  (auto-detected)
#   BACKUP_DIR      output directory                   (default: ./backups)
#   RETAIN_DAYS     delete backups older than N days   (default: 30, 0=disable)
#
# Usage:
#   bash scripts/backup.sh
#   RETAIN_DAYS=0 bash scripts/backup.sh         # keep everything
#   COMPOSE_FILE=docker-compose.yml bash scripts/backup.sh   # prod stack
#
# Schedule nightly via cron:
#   0 3 * * * cd /path/to/JaPaczeSercemDemo && bash scripts/backup.sh >> backups/backup.log 2>&1
# =============================================================================

set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"  # repo root

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.dev.yml}"
PG_SERVICE="${PG_SERVICE:-postgres}"
PG_DB="${PG_DB:-catadoption}"
PG_USER="${PG_USER:-directus}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETAIN_DAYS="${RETAIN_DAYS:-30}"

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
DB_FILE="$BACKUP_DIR/db-$TIMESTAMP.sql.gz"
UPLOADS_FILE="$BACKUP_DIR/uploads-$TIMESTAMP.tar.gz"

mkdir -p "$BACKUP_DIR"

echo ""
echo "📦 Backup — $(date '+%Y-%m-%d %H:%M:%S')"
echo "   compose:  $COMPOSE_FILE"
echo "   out dir:  $BACKUP_DIR"
echo ""

# ── 1. Database ─────────────────────────────────────────────────────────────
echo "── 1/2 Dumping database"
if ! docker compose -f "$COMPOSE_FILE" ps --format json 2>/dev/null | grep -q "$PG_SERVICE"; then
  echo "❌ Postgres service '$PG_SERVICE' not running in $COMPOSE_FILE"
  exit 1
fi

# `-T` disables TTY so the output is a clean binary stream we can pipe.
docker compose -f "$COMPOSE_FILE" exec -T "$PG_SERVICE" \
  pg_dump -U "$PG_USER" -d "$PG_DB" --no-owner --no-privileges \
  | gzip > "$DB_FILE"

DB_SIZE=$(du -h "$DB_FILE" | cut -f1)
echo "   ✓ $DB_FILE ($DB_SIZE)"

# ── 2. Uploads ──────────────────────────────────────────────────────────────
echo "── 2/2 Archiving uploads volume"

# Auto-detect the uploads volume name (project prefix varies by folder).
if [ -z "${UPLOADS_VOLUME:-}" ]; then
  UPLOADS_VOLUME=$(docker volume ls --format '{{.Name}}' | grep -E 'directus_(dev_)?uploads$' | head -1)
fi

if [ -z "$UPLOADS_VOLUME" ]; then
  echo "❌ Could not auto-detect uploads volume. Set UPLOADS_VOLUME=<name>."
  echo "   Available volumes:"
  docker volume ls --format '   {{.Name}}'
  exit 1
fi

# Tar the volume from inside a throwaway alpine container — no need to
# mount the host filesystem at all. Output streams to a host-side file.
docker run --rm \
  -v "$UPLOADS_VOLUME":/data:ro \
  -v "$(pwd)/$BACKUP_DIR":/backup \
  alpine tar -czf "/backup/uploads-$TIMESTAMP.tar.gz" -C /data .

UPLOADS_SIZE=$(du -h "$UPLOADS_FILE" | cut -f1)
echo "   ✓ $UPLOADS_FILE ($UPLOADS_SIZE)"

# ── 3. Retention ────────────────────────────────────────────────────────────
if [ "$RETAIN_DAYS" -gt 0 ]; then
  echo ""
  echo "── Pruning backups older than $RETAIN_DAYS days"
  find "$BACKUP_DIR" -maxdepth 1 -type f \
    \( -name 'db-*.sql.gz' -o -name 'uploads-*.tar.gz' \) \
    -mtime +"$RETAIN_DAYS" -print -delete || true
fi

echo ""
echo "✅ Backup complete."
echo "   To restore:  bash scripts/restore.sh $TIMESTAMP"
