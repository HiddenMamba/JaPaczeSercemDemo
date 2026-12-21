# ── Patch homepage singleton ──────────────────────────────────────────────
# The homepage has a structural layout (Hero + stats + section headers) that
# doesn't fit the free-form `pages` collection, so it gets its own singleton.
# Every OTHER page uses `pages` with slug + title + rich HTML.
#
# Idempotent: safe to re-run. On re-run it also REFRESHES Polish labels and
# REMOVES obsolete fields, so renames and shrinks propagate cleanly.
#
# Usage:
#   .\directus\patch-page-content.ps1
#     10|#   .\directus\patch-page-content.ps1 -DirectusUrl "https://..." -Email "..." -Password "..."

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

Write-Host ""
Write-Host "=== Patch homepage singleton ==="
Write-Host "   Target: $DirectusUrl"
Write-Host ""

$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

# ── Field helper ────────────────────────────────────────────────────────────

function New-TextField {
  param(
    [string]$Field,
    [string]$Label,
    [string]$Default,
    [switch]$Multiline
  )
  $interface = if ($Multiline) { "input-multiline" } else { "input" }
  $type      = if ($Multiline) { "text" }            else { "string" }
  @{
    field  = $Field
    type   = $type
    schema = @{ default_value = $Default; is_nullable = $true }
    meta   = @{
      interface    = $interface
      width        = "full"
      translations = @(@{ language = "pl-PL"; translation = $Label })
    }
  }
}

# ── Homepage definition ─────────────────────────────────────────────────────
# Order here = field order in the admin form.

$collection = "homepage"
$icon       = "home"
$singular   = "Strona główna"
$plural     = "Strona główna"
$note       = "Teksty wyświetlane na stronie głównej"

$fields = @(
  New-TextField -Field "hero_eyebrow"              -Label "Nadtytuł"                                       -Default "Fundacja adopcyjna"
  New-TextField -Field "hero_title"                -Label "Tytuł"                                          -Default "Daj kotu dom na zawsze"
  New-TextField -Field "hero_subtitle"             -Label "Podtytuł"                                       -Default "Przeglądaj nasze koty szukające kochających rodzin i otwórz swoje serce. Każdy z nich ma własną historię — poznaj ją." -Multiline
  New-TextField -Field "hero_cta_primary_label"    -Label 'Tekst przycisku „Poznaj koty"'                  -Default "Poznaj nasze koty"
  New-TextField -Field "hero_cta_randomize_label"  -Label 'Tekst przycisku „Losuj kota"'                   -Default "Pokaż mi losowego kota"
  New-TextField -Field "hero_cta_support_label"    -Label "Tekst linku do strony wsparcia"                 -Default "lub zobacz, jak możesz nas wesprzeć →"
  New-TextField -Field "featured_cats_heading"     -Label 'Nagłówek sekcji „Wyróżnione koty"'              -Default "Wyróżnione koty"
  New-TextField -Field "news_heading"              -Label 'Nagłówek sekcji „Ostatnie aktualności"'         -Default "Ostatnie aktualności"
  New-TextField -Field "stats_available_label"     -Label 'Etykieta „Kotów szuka domu"'                    -Default "Kotów szuka domu"
  New-TextField -Field "stats_adopted_label"       -Label 'Etykieta „Kotów znalazło dom"'                  -Default "Kotów znalazło dom"
  New-TextField -Field "stats_years_label"         -Label 'Etykieta „Lat działalności"'                    -Default "Lat działalności"
  New-TextField -Field "forever_home_heading"      -Label 'Nagłówek sekcji „Koty w domach stałych"'        -Default "Koty w domach stałych"
  New-TextField -Field "forever_home_subtitle"     -Label 'Podtytuł sekcji „Koty w domach stałych"'        -Default "Najnowsze zdjęcia naszych podopiecznych, które już są u siebie." -Multiline
)

# ── Fields that should be removed if they linger from a previous shape ─────
$obsoleteFields = @(
  "featured_cats_empty"           # no longer an editable string
  "featured_cats_link_label"      # hardcoded nav affordance
  "news_link_label"               # hardcoded nav affordance
  "forever_home_link_label"       # hardcoded nav affordance
)

# ── Create collection + fields + seed ───────────────────────────────────────

Write-Host "=== $collection ==="

if (-not (Test-Collection -Ctx $ctx -Collection $collection)) {
  $payload = @{
    collection = $collection
    meta       = @{
      singleton    = $true
      icon         = $icon
      note         = $note
      translations = @(@{
        language    = "pl-PL"
        translation = $plural
        singular    = $singular
        plural      = $plural
      })
    }
    schema     = @{ name = $collection }
    fields     = @(
      @{
        field  = "id"
        type   = "uuid"
        schema = @{ is_primary_key = $true; has_auto_increment = $false }
        meta   = @{ hidden = $true; readonly = $true; special = @("uuid") }
      }
    )
  }
  Invoke-Directus -Ctx $ctx -Method POST -Path "/collections" -Body $payload | Out-Null
  OK "$collection collection created (singleton)"
} else {
  WARN "$collection collection already exists"
  Invoke-Directus -Ctx $ctx -Method PATCH -Path "/collections/$collection" -Body @{
    meta = @{
      icon         = $icon
      note         = $note
      translations = @(@{
        language    = "pl-PL"
        translation = $plural
        singular    = $singular
        plural      = $plural
      })
    }
  } | Out-Null
}

# Create missing fields
foreach ($f in $fields) {
  Add-FieldIfMissing -Ctx $ctx -Collection $collection -Field $f.field -Payload $f
}

# ALWAYS refresh labels (translations) on existing fields so renames propagate.
foreach ($f in $fields) {
  Invoke-Directus -Ctx $ctx -Method PATCH -Path "/fields/$collection/$($f.field)" -Body @{
    meta = @{
      interface    = $f.meta.interface
      width        = "full"
      translations = $f.meta.translations
    }
  } | Out-Null
}
OK "Field labels refreshed"

# Remove obsolete fields from any older install
foreach ($obsolete in $obsoleteFields) {
  Remove-FieldIfExists -Ctx $ctx -Collection $collection -Field $obsolete
}

# Seed defaults ONLY into fields that are currently null/empty.
$currentResp = Invoke-Directus -Ctx $ctx -Method GET -Path "/items/$collection"
$current = if ($currentResp) { $currentResp.data } else { $null }
$seed = @{}
foreach ($f in $fields) {
  $existing = if ($current) { $current.$($f.field) } else { $null }
  if ([string]::IsNullOrEmpty($existing)) {
    $seed[$f.field] = $f.schema.default_value
  }
}
if ($seed.Count -gt 0) {
  Set-Singleton -Ctx $ctx -Collection $collection -Payload $seed
  OK "Seeded $($seed.Count) default value(s)"
} else {
  WARN "All fields already have content — no defaults overwritten"
}

Grant-PublicRead -Ctx $ctx -Collections @($collection)

Write-Host ""
Write-Host "=== Done! ===" -ForegroundColor Green
Write-Host "  Edit: $DirectusUrl/admin/content/homepage"
Write-Host "  Other pages live in 'Strony' as free-form content."
