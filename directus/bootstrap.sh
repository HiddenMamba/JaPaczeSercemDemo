#!/usr/bin/env bash
# =============================================================================
# directus/bootstrap.sh
# One-shot fresh-clone bootstrap. Takes an empty Docker Postgres + Directus
# stack and produces a fully working CMS + frontend.
#
# Steps (each delegated to a dedicated script — SRP):
#   1. setup.sh              → schema + permissions + singletons
#   2. patch-menu-items.sh   → top-bar links in correct order
#   3. patch-page-content.sh → per-page copy singletons (homepage, koty, etc.)
#   4. seed.sh               → demo content (cats, news, support methods)
#   5. import-cats.sh        → optional: import from posortowane_koty/
#
# Each child script is idempotent, so re-running bootstrap.sh on an already
# bootstrapped DB is a no-op. Skip the import step with `SKIP_IMPORT=1`.
#
# Usage:
#   bash directus/bootstrap.sh
#   SKIP_IMPORT=1 bash directus/bootstrap.sh
#   DIRECTUS_EMAIL=you@email.com DIRECTUS_PASSWORD=pw bash directus/bootstrap.sh
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "🐾 Bootstrap — fresh install"
echo ""

echo "── 1/5 — schema + permissions + singletons"
bash "$SCRIPT_DIR/setup.sh"

echo ""
echo "── 2/5 — menu items"
bash "$SCRIPT_DIR/patch-menu-items.sh"

echo ""
echo "── 3/5 — page content singletons"
bash "$SCRIPT_DIR/patch-page-content.sh"

echo ""
echo "── 4/5 — demo content"
bash "$SCRIPT_DIR/seed.sh"

if [ "${SKIP_IMPORT:-0}" = "0" ] && [ -d "$SCRIPT_DIR/../posortowane_koty" ]; then
  echo ""
  echo "── 5/5 — importing cats from posortowane_koty/"
  bash "$SCRIPT_DIR/import-cats.sh" || echo "   (import-cats failed — re-run manually if needed)"
else
  echo ""
  echo "── 5/5 — skipping cat import (SKIP_IMPORT=1 or folder missing)"
fi

echo ""
echo "✅ Bootstrap complete!"
echo "   Next: create frontend/.env.local with DIRECTUS_TOKEN, then npm run dev"
