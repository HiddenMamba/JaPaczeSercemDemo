#!/usr/bin/env bash
# =============================================================================
# directus/migrate.sh
# Apply ALL patch-*.sh scripts in the correct order against a live Directus
# instance. Safe on already-up-to-date instances — each patch is idempotent
# and skips what's already in place.
#
# Use this when:
#   - You've pulled new code and want the live CMS caught up.
#   - You're setting up a second environment (Render, staging, VPS).
#
# Do NOT use for a fresh install — call bootstrap.sh instead (it does
# setup + seed too).
#
# Order matters: later patches may assume fields/collections from earlier
# ones (e.g. patch-labels depends on all collections existing).
#
# Usage:
#   bash directus/migrate.sh
#   DIRECTUS_URL=https://cms.example.com \
#   DIRECTUS_EMAIL=you@email.com \
#   DIRECTUS_PASSWORD=yourpass \
#     bash directus/migrate.sh
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "🔧 Migrate — applying all patches in order"
echo ""

# Order encodes dependencies. Keep this list in sync with migrate.ps1.
PATCHES=(
  "patch-page-style.sh"           # page_style collection + theme field (drops old colour pickers)
  "patch-cat-status.sh"           # drop legacy `reserved` status
  "patch-forever-home-photos.sh"  # forever_home_photos collection
  "patch-site-settings.sh"        # not_found_image, contact phone, drops banner_color + contact form switch
  "patch-menu-items.sh"           # reconcile top-bar links
  "patch-page-content.sh"         # per-page copy singletons (homepage/koty/aktualnosci/wesprzyj/kontakt)
  "patch-labels.sh"               # Polish labels (must run after all collections exist)
)

for patch in "${PATCHES[@]}"; do
  echo "── $patch"
  if ! bash "$SCRIPT_DIR/$patch"; then
    echo ""
    echo "❌ $patch failed — aborting to avoid applying later patches on top of a broken state."
    echo "   Fix the issue above, then re-run: bash directus/migrate.sh"
    exit 1
  fi
  echo ""
done

echo "✅ Migrate complete!"
echo "   If you added new fields, restart Directus to flush its schema cache:"
echo "     docker compose -f docker-compose.dev.yml restart directus"
