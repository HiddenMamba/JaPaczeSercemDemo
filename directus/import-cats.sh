#!/usr/bin/env bash
# ── Import cats from posortowane_koty/ into Directus ──────────────────────────
#
# Thin wrapper around `import-cats.mjs`. Requires Node 18+.
#
# Local usage:
#   bash directus/import-cats.sh
#
# Against a remote CMS (e.g. Render):
#   DIRECTUS_URL=https://ja-pacze-sercem-cms.onrender.com \
#   DIRECTUS_EMAIL=admin@... \
#   DIRECTUS_PASSWORD=yourpass \
#   bash directus/import-cats.sh
#
# Useful flags (environment variables):
#   OVERWRITE=1   update existing cats instead of skipping
#   DRY_RUN=1    preview what would happen, do not write
#   DEBUG=1      print stack traces on failure
#
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "❌ Node.js is required (Node 18+). Install from https://nodejs.org/"
  exit 1
fi

NODE_MAJOR=$(node -e 'process.stdout.write(String(process.versions.node.split(".")[0]))')
if [ "${NODE_MAJOR}" -lt 18 ]; then
  echo "❌ Node 18+ required (found v$(node -v | sed 's/^v//'))"
  exit 1
fi

exec node "$SCRIPT_DIR/import-cats.mjs"
