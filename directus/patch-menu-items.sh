#!/usr/bin/env bash
# ── Patch menu_items on an existing Directus instance ─────────────────────────
#
# Ensures the five top-bar links expected by the current frontend exist and
# are ordered correctly. Safe to re-run — each item is inserted only if its
# URL is not already present.
#
# Local usage:
#   bash directus/patch-menu-items.sh
#
# Against Render:
#   DIRECTUS_URL=https://ja-pacze-sercem-cms.onrender.com \
#   DIRECTUS_EMAIL=admin@... \
#   DIRECTUS_PASSWORD=yourpass \
#   bash directus/patch-menu-items.sh

set -euo pipefail

DIRECTUS_URL=${DIRECTUS_URL:-http://localhost:8055}
DIRECTUS_EMAIL=${DIRECTUS_EMAIL:-admin@example.com}
DIRECTUS_PASSWORD=${DIRECTUS_PASSWORD:-admin123}

echo ""
echo "🐱 Patch menu_items at $DIRECTUS_URL"
echo ""

TOKEN=$(curl -s -X POST "$DIRECTUS_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$DIRECTUS_EMAIL\",\"password\":\"$DIRECTUS_PASSWORD\"}" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['access_token'])" 2>/dev/null)

if [ -z "$TOKEN" ]; then
  echo "❌ Could not authenticate"
  exit 1
fi
echo "✅ Authenticated"

# Items in the desired top-bar order. Tuples: url|label|order
DESIRED=(
  "/o-nas|O nas|1"
  "/aktualnosci|Aktualności|2"
  "/koty-w-domach-stalych|Koty w domach stałych|3"
  "/koty-za-teczowym-mostem|Za tęczowym mostem|4"
  "/kontakt|Kontakt|5"
  "/wesprzyj-nas|Wesprzyj nas|6"
)

# Pull current menu items once so we don't hit the API in a loop.
CURRENT=$(curl -g -s "$DIRECTUS_URL/items/menu_items?fields=id,url,order&limit=-1" \
  -H "Authorization: Bearer $TOKEN")

for TUPLE in "${DESIRED[@]}"; do
  URL="${TUPLE%%|*}"
  REST="${TUPLE#*|}"
  LABEL="${REST%%|*}"
  ORDER="${REST##*|}"

  # Match on NORMALISED URL (strip leading/trailing slash) so previously-seeded
  # items like "koty-w-domach-stalych" (no leading /) line up with the canonical
  # "/koty-w-domach-stalych" we use now — otherwise we'd create a duplicate.
  EXISTING_ID=$(echo "$CURRENT" | python3 -c "
import sys, json
want = '$URL'.strip('/').lower()
data = json.load(sys.stdin).get('data', [])
for item in data:
    have = (item.get('url') or '').strip('/').lower()
    if have == want:
        print(item['id']); break
" 2>/dev/null || echo "")

  if [ -n "$EXISTING_ID" ]; then
    # Keep label/order in sync so re-runs correct drift.
    curl -s -X PATCH "$DIRECTUS_URL/items/menu_items/$EXISTING_ID" \
      -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
      -d "{\"label\":\"$LABEL\",\"order\":$ORDER,\"open_in_new_tab\":false}" > /dev/null
    echo "   ~ updated $URL (order=$ORDER)"
  else
    curl -s -X POST "$DIRECTUS_URL/items/menu_items" \
      -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
      -d "{\"label\":\"$LABEL\",\"url\":\"$URL\",\"order\":$ORDER,\"open_in_new_tab\":false}" > /dev/null
    echo "   ✓ created $URL (order=$ORDER)"
  fi
done

echo ""
echo "✅ Done."
