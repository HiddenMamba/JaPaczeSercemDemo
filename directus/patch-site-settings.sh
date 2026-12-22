#!/usr/bin/env bash
# ── Patch site_settings on an existing Directus instance ──────────────────────
# Adds newer optional fields and removes the retired banner_color and
# contact_form_enabled fields.
#
# Usage:
#   DIRECTUS_URL=https://your-cms.onrender.com \
#   DIRECTUS_EMAIL=you@email.com \
#   DIRECTUS_PASSWORD=yourpass \
#   bash directus/patch-site-settings.sh

set -euo pipefail

DIRECTUS_URL=${DIRECTUS_URL:-http://localhost:8055}
DIRECTUS_EMAIL=${DIRECTUS_EMAIL:-admin@example.com}
DIRECTUS_PASSWORD=${DIRECTUS_PASSWORD:-admin123}

GREEN="\033[0;32m"; YELLOW="\033[1;33m"; RED="\033[0;31m"; NC="\033[0m"
ok()   { echo -e "${GREEN}  ✓ $1${NC}"; }
warn() { echo -e "${YELLOW}  ~ $1${NC}"; }
fail() { echo -e "${RED}  ✗ $1${NC}"; }

echo ""
echo "⚙️ Patch site_settings"
echo "   Target: $DIRECTUS_URL"
echo ""

TOKEN=$(curl -s -X POST "$DIRECTUS_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$DIRECTUS_EMAIL\",\"password\":\"$DIRECTUS_PASSWORD\"}" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['access_token'])" 2>/dev/null)

if [ -z "$TOKEN" ]; then
  fail "Could not authenticate"
  exit 1
fi
ok "Authenticated"

api() {
  curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" "$@"
}

add_field() {
  local COLLECTION="$1"
  local FIELD="$2"
  local PAYLOAD="$3"

  EXISTS=$(api "$DIRECTUS_URL/fields/$COLLECTION/$FIELD" \
    | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'data' in d else 'no')" 2>/dev/null)

  if [ "$EXISTS" = "yes" ]; then
    warn "$COLLECTION.$FIELD already exists"
    return
  fi

  RESULT=$(api -X POST "$DIRECTUS_URL/fields/$COLLECTION" -d "$PAYLOAD")
  if echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); exit(0 if 'data' in d else 1)" 2>/dev/null; then
    ok "$COLLECTION.$FIELD created"
  else
    fail "$COLLECTION.$FIELD failed: $(echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('errors',[{}])[0].get('message','?'))" 2>/dev/null)"
    exit 1
  fi
}

patch_field() {
  local COLLECTION="$1"
  local FIELD="$2"
  local PAYLOAD="$3"

  RESULT=$(api -X PATCH "$DIRECTUS_URL/fields/$COLLECTION/$FIELD" -d "$PAYLOAD")
  if echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); exit(0 if 'data' in d else 1)" 2>/dev/null; then
    ok "$COLLECTION.$FIELD updated"
  else
    fail "$COLLECTION.$FIELD update failed: $(echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('errors',[{}])[0].get('message','?'))" 2>/dev/null)"
    exit 1
  fi
}

delete_field() {
  local COLLECTION="$1"
  local FIELD="$2"

  EXISTS=$(api "$DIRECTUS_URL/fields/$COLLECTION/$FIELD" \
    | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'data' in d else 'no')" 2>/dev/null)

  if [ "$EXISTS" != "yes" ]; then
    warn "$COLLECTION.$FIELD already removed"
    return
  fi

  RESULT=$(api -X DELETE "$DIRECTUS_URL/fields/$COLLECTION/$FIELD")
  if [ -z "$RESULT" ]; then
    ok "$COLLECTION.$FIELD removed"
  else
    fail "$COLLECTION.$FIELD removal failed: $(echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('errors',[{}])[0].get('message','?'))" 2>/dev/null)"
    exit 1
  fi
}

ensure_relation() {
  local COLLECTION="$1"
  local FIELD="$2"
  local RELATED="$3"
  local ON_DELETE="$4"

  EXISTS=$(api "$DIRECTUS_URL/relations/$COLLECTION/$FIELD" \
    | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'data' in d else 'no')" 2>/dev/null)

  if [ "$EXISTS" = "yes" ]; then
    RESULT=$(api -X PATCH "$DIRECTUS_URL/relations/$COLLECTION/$FIELD" -d "{
      \"collection\":\"$COLLECTION\",
      \"field\":\"$FIELD\",
      \"related_collection\":\"$RELATED\",
      \"schema\":{\"on_delete\":\"$ON_DELETE\"},
      \"meta\":{
        \"many_collection\":\"$COLLECTION\",
        \"many_field\":\"$FIELD\",
        \"one_collection\":\"$RELATED\",
        \"one_field\":null,
        \"one_collection_field\":null,
        \"one_allowed_collections\":null,
        \"junction_field\":null,
        \"sort_field\":null,
        \"one_deselect_action\":\"nullify\"
      }
    }")
    ACTION="updated"
  else
    RESULT=$(api -X POST "$DIRECTUS_URL/relations" -d "{
      \"collection\":\"$COLLECTION\",
      \"field\":\"$FIELD\",
      \"related_collection\":\"$RELATED\",
      \"schema\":{\"on_delete\":\"$ON_DELETE\"},
      \"meta\":{
        \"many_collection\":\"$COLLECTION\",
        \"many_field\":\"$FIELD\",
        \"one_collection\":\"$RELATED\",
        \"one_field\":null,
        \"one_collection_field\":null,
        \"one_allowed_collections\":null,
        \"junction_field\":null,
        \"sort_field\":null,
        \"one_deselect_action\":\"nullify\"
      }
    }")
    ACTION="created"
  fi

  if echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); exit(0 if 'data' in d else 1)" 2>/dev/null; then
    ok "$COLLECTION.$FIELD relation $ACTION"
  else
    fail "$COLLECTION.$FIELD relation failed: $(echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('errors',[{}])[0].get('message','?'))" 2>/dev/null)"
    exit 1
  fi
}

add_field "site_settings" "not_found_image" '{
  "field":"not_found_image","type":"uuid",
  "schema":{"is_nullable":true,"foreign_key_table":"directus_files","foreign_key_column":"id"},
  "meta":{"interface":"file-image",
  "note":"Opcjonalny obrazek na stronę 404 - gdy pusty, pozostaje domyślne emoji",
  "translations":[{"language":"pl-PL","translation":"Obrazek strony 404"}]}
}'

patch_field "site_settings" "not_found_image" '{
  "schema":{"is_nullable":true},
  "meta":{"interface":"file-image",
  "note":"Opcjonalny obrazek na stronę 404 - gdy pusty, pozostaje domyślne emoji",
  "translations":[{"language":"pl-PL","translation":"Obrazek strony 404"}]}
}'

ensure_relation "site_settings" "not_found_image" "directus_files" "SET NULL"

# The banner now follows the site theme (page_style.theme).
delete_field "site_settings" "banner_color"

patch_field "site_settings" "contact_email_visible" '{
  "type":"boolean","schema":{"default_value":true},
  "meta":{"interface":"boolean",
  "note":"Pokazuj adres e-mail na stronie Kontakt i w formularzu adopcyjnym"}
}'

# The contact form was replaced by the public address. The visibility switch did
# nothing until now, so turn it on once, while the old form switch still exists;
# later runs keep whatever the editor chose.
if api "$DIRECTUS_URL/fields/site_settings/contact_form_enabled" | grep -q '"data"'; then
  RESULT=$(api -X PATCH "$DIRECTUS_URL/items/site_settings" -d '{"contact_email_visible":true}')
  if echo "$RESULT" | python3 -c "import sys,json; d=json.load(sys.stdin); exit(0 if 'data' in d else 1)" 2>/dev/null; then
    ok "site_settings.contact_email_visible turned on"
  else
    fail "site_settings.contact_email_visible could not be turned on"
    exit 1
  fi
fi
delete_field "site_settings" "contact_form_enabled"

# Field definitions live in schema-snapshot.json.
for f in contact_phone_visible contact_phone; do
  FIELD_DEF=$(python3 - "$(dirname "${BASH_SOURCE[0]}")/schema-snapshot.json" "$f" <<'PY'
import json, sys
fields = json.load(open(sys.argv[1], encoding="utf-8"))["fields"]
print(json.dumps(next(x for x in fields if x["collection"] == "site_settings" and x["field"] == sys.argv[2])))
PY
)
  add_field "site_settings" "$f" "$FIELD_DEF"
done

echo ""
echo -e "${GREEN}=== Done! ===${NC}"
echo "  site_settings is updated"
echo "  Run bash directus/patch-labels.sh if you want labels refreshed"
echo ""
