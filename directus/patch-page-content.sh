#!/usr/bin/env bash
# ── Patch homepage singleton ──────────────────────────────────────────────
# The homepage has a structural layout (Hero + stats + section headers) that
# doesn't fit the free-form `pages` collection, so it gets its own singleton.
#
# Every OTHER page (koty / aktualnosci / wesprzyj / kontakt) uses the shared
# `pages` collection with slug + title + rich HTML content, so editors get
# the same WYSIWYG experience as "O nas".
#
# Idempotent: safe to re-run.
#
# Usage:
#   DIRECTUS_URL=http://localhost:8055 DIRECTUS_EMAIL=... DIRECTUS_PASSWORD=... \
#     bash directus/patch-page-content.sh

set -euo pipefail

DIRECTUS_URL=${DIRECTUS_URL:-http://localhost:8055}
DIRECTUS_EMAIL=${DIRECTUS_EMAIL:-admin@example.com}
DIRECTUS_PASSWORD=${DIRECTUS_PASSWORD:-admin123}

GREEN="\033[0;32m"; YELLOW="\033[1;33m"; RED="\033[0;31m"; NC="\033[0m"
ok()   { echo -e "${GREEN}  ✓ $1${NC}"; }
warn() { echo -e "${YELLOW}  ~ $1${NC}"; }
fail() { echo -e "${RED}  ✗ $1${NC}"; }

# Prefer python3, fall back to python (Windows Git Bash).
if command -v python3 >/dev/null 2>&1; then PY=python3
elif command -v python  >/dev/null 2>&1; then PY=python
else fail "python3 or python required for JSON parsing"; exit 1
fi

echo ""
echo "=== Patch homepage singleton ==="
echo "   Target: $DIRECTUS_URL"
echo ""

TOKEN=$(curl -s -X POST "$DIRECTUS_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$DIRECTUS_EMAIL\",\"password\":\"$DIRECTUS_PASSWORD\"}" \
  | $PY -c "import sys,json; print(json.load(sys.stdin)['data']['access_token'])" 2>/dev/null)

if [ -z "$TOKEN" ]; then fail "Authentication failed"; exit 1; fi
ok "Authenticated"

api() {
  curl -s -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json; charset=utf-8" "$@"
}

collection_exists() {
  local col="$1"
  api "$DIRECTUS_URL/collections/$col" \
    | $PY -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'data' in d else 'no')" 2>/dev/null
}

field_exists() {
  local col="$1" f="$2"
  api "$DIRECTUS_URL/fields/$col/$f" \
    | $PY -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'data' in d else 'no')" 2>/dev/null
}

create_homepage() {
  local payload
  payload=$($PY -c "
import json
print(json.dumps({
  'collection': 'homepage',
  'meta': {
    'singleton': True,
    'icon': 'home',
    'note': 'Teksty wyświetlane na stronie głównej',
    'translations': [{
      'language': 'pl-PL',
      'translation': 'Strona główna',
      'singular':    'Strona główna',
      'plural':      'Strona główna'
    }]
  },
  'schema': { 'name': 'homepage' },
  'fields': [{
    'field': 'id',
    'type': 'uuid',
    'schema': { 'is_primary_key': True, 'has_auto_increment': False },
    'meta': { 'hidden': True, 'readonly': True, 'special': ['uuid'] }
  }]
}))")
  RESULT=$(api -X POST "$DIRECTUS_URL/collections" -d "$payload")
  if echo "$RESULT" | $PY -c "import sys,json; d=json.load(sys.stdin); exit(0 if 'data' in d else 1)" 2>/dev/null; then
    ok "homepage collection created (singleton)"
  else
    fail "homepage collection create failed"
    echo "$RESULT"; exit 1
  fi
}

# add_text_field <field> <label> <default> <multiline:yes|no>
add_text_field() {
  local f="$1" label="$2" default="$3" multiline="$4"

  if [ "$(field_exists homepage "$f")" = "yes" ]; then
    warn "homepage.$f already exists"
    return
  fi

  local type interface
  if [ "$multiline" = "yes" ]; then type="text"; interface="input-multiline"
  else                              type="string"; interface="input"
  fi

  local payload
  payload=$(DEF="$default" LBL="$label" F="$f" T="$type" I="$interface" $PY -c "
import os, json
print(json.dumps({
  'field': os.environ['F'],
  'type': os.environ['T'],
  'schema': { 'default_value': os.environ['DEF'], 'is_nullable': True },
  'meta': {
    'interface': os.environ['I'],
    'width': 'full',
    'translations': [{ 'language': 'pl-PL', 'translation': os.environ['LBL'] }]
  }
}))")

  RESULT=$(api -X POST "$DIRECTUS_URL/fields/homepage" -d "$payload")
  if echo "$RESULT" | $PY -c "import sys,json; d=json.load(sys.stdin); exit(0 if 'data' in d else 1)" 2>/dev/null; then
    ok "homepage.$f created"
  else
    fail "homepage.$f create failed: $(echo "$RESULT" | $PY -c "import sys,json; d=json.load(sys.stdin); print(d.get('errors',[{}])[0].get('message','?'))" 2>/dev/null)"
    exit 1
  fi
}

# seed_if_null <field> <default>
seed_if_null() {
  local f="$1" default="$2"
  local current
  current=$(api "$DIRECTUS_URL/items/homepage?fields=$f" \
    | $PY -c "import sys,json; d=json.load(sys.stdin).get('data') or {}; v=d.get('$f'); print('' if v is None else v)" 2>/dev/null)
  if [ -n "$current" ]; then return; fi

  local payload
  payload=$(DEF="$default" F="$f" $PY -c "
import os, json
print(json.dumps({ os.environ['F']: os.environ['DEF'] }))")
  api -X PATCH "$DIRECTUS_URL/items/homepage" -d "$payload" >/dev/null
  ok "homepage.$f seeded"
}

# ── Homepage fields ─────────────────────────────────────────────────────────

echo "=== homepage ==="

if [ "$(collection_exists homepage)" = "no" ]; then
  create_homepage
else
  warn "homepage collection already exists"
fi

# Field list: "field|label|default|multiline"
FIELDS=(
  "hero_eyebrow|Nadtytuł|Fundacja adopcyjna|no"
  "hero_title|Tytuł|Daj kotu dom na zawsze|no"
  "hero_subtitle|Podtytuł|Przeglądaj nasze koty szukające kochających rodzin i otwórz swoje serce. Każdy z nich ma własną historię — poznaj ją.|yes"
  "hero_cta_primary_label|Tekst przycisku „Poznaj koty”|Poznaj nasze koty|no"
  "hero_cta_randomize_label|Tekst przycisku „Losuj kota”|Pokaż mi losowego kota|no"
  "hero_cta_support_label|Tekst linku do strony wsparcia|lub zobacz, jak możesz nas wesprzeć →|no"
  "featured_cats_heading|Nagłówek sekcji „Wyróżnione koty”|Wyróżnione koty|no"
  "news_heading|Nagłówek sekcji „Ostatnie aktualności”|Ostatnie aktualności|no"
  "stats_available_label|Etykieta „Kotów szuka domu”|Kotów szuka domu|no"
  "stats_adopted_label|Etykieta „Kotów znalazło dom”|Kotów znalazło dom|no"
  "stats_years_label|Etykieta „Lat działalności”|Lat działalności|no"
  "forever_home_heading|Nagłówek sekcji „Koty w domach stałych”|Koty w domach stałych|no"
  "forever_home_subtitle|Podtytuł sekcji „Koty w domach stałych”|Najnowsze zdjęcia naszych podopiecznych, które już są u siebie.|yes"
)

# Fields that may linger from an older shape — drop them on re-run.
OBSOLETE=(
  "featured_cats_empty"
  "featured_cats_link_label"
  "news_link_label"
  "forever_home_link_label"
)

for line in "${FIELDS[@]}"; do
  IFS='|' read -r f lbl def multi <<<"$line"
  add_text_field "$f" "$lbl" "$def" "$multi"
done

# Refresh labels on existing fields so renames propagate.
refresh_label() {
  local f="$1" lbl="$2" multi="$3"
  local interface
  if [ "$multi" = "yes" ]; then interface="input-multiline"; else interface="input"; fi
  local payload
  payload=$(LBL="$lbl" I="$interface" $PY -c "
import os, json
print(json.dumps({'meta': {
  'interface': os.environ['I'],
  'width': 'full',
  'translations': [{'language':'pl-PL','translation': os.environ['LBL']}]
}}))")
  api -X PATCH "$DIRECTUS_URL/fields/homepage/$f" -d "$payload" >/dev/null
}

for line in "${FIELDS[@]}"; do
  IFS='|' read -r f lbl def multi <<<"$line"
  refresh_label "$f" "$lbl" "$multi"
done
ok "Field labels refreshed"

# Drop obsolete fields from any older install.
for f in "${OBSOLETE[@]}"; do
  code=$(curl -sS -o /dev/null -w "%{http_code}" -X DELETE "$DIRECTUS_URL/fields/homepage/$f" -H "Authorization: Bearer $TOKEN")
  case "$code" in
    204) ok "dropped obsolete homepage.$f" ;;
    403|404) ;; # not present — fine
    *)   warn "DELETE homepage.$f returned HTTP $code" ;;
  esac
done

for line in "${FIELDS[@]}"; do
  IFS='|' read -r f lbl def multi <<<"$line"
  seed_if_null "$f" "$def"
done

# ── Public read ─────────────────────────────────────────────────────────────
echo ""
echo "=== Granting public read ==="

POLICIES=$(api "$DIRECTUS_URL/policies?fields=id,admin_access&limit=20")
PUBLIC_POLICY=$(echo "$POLICIES" | $PY -c "
import sys,json
d = json.load(sys.stdin).get('data', [])
for p in d:
    if not p.get('admin_access'):
        print(p['id']); break
" 2>/dev/null)

if [ -z "$PUBLIC_POLICY" ]; then
  fail "Could not find public policy"
else
  PERMS_PAYLOAD=$($PY -c "
import json
print(json.dumps([{'policy':'$PUBLIC_POLICY','collection':'homepage','action':'read','fields':['*']}]))")
  api -X POST "$DIRECTUS_URL/permissions" -d "$PERMS_PAYLOAD" >/dev/null 2>&1 || warn "Permission may already exist"
  ok "Granted public read on homepage"
fi

echo ""
echo -e "${GREEN}=== Done! ===${NC}"
echo "  Edit: $DIRECTUS_URL/admin/content/homepage"
echo "  Other pages (Kontakt, Aktualnosci, Wesprzyj, Adopcja) live in 'Strony' as free-form content."
