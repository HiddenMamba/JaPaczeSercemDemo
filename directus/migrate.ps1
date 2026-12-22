# =============================================================================
# directus/migrate.ps1
# Apply ALL patch-*.ps1 scripts in the correct order against a live Directus
# instance. Mirror of migrate.sh.
#
# Use this when you've pulled new code and want the live CMS caught up,
# or when setting up a second environment (Render, staging, VPS).
#
# Do NOT use for a fresh install - call bootstrap.ps1 instead.
#
# Order matters: later patches may assume fields/collections from earlier
# ones (e.g. patch-labels depends on all collections existing).
#
# Usage:
#   .\directus\migrate.ps1
#   .\directus\migrate.ps1 -DirectusUrl "https://..." -Email "..." -Password "..."
# =============================================================================

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "Migrate - applying all patches in order"
Write-Host ""

# Order encodes dependencies. Keep this list in sync with migrate.sh.
$patches = @(
  "patch-page-style.ps1"           # page_style collection + theme field (drops old colour pickers)
  "patch-cat-status.ps1"           # drop legacy `reserved` status
  "patch-forever-home-photos.ps1"  # forever_home_photos collection
  "patch-site-settings.ps1"        # not_found_image, contact phone, drops banner_color + contact form switch
  "patch-menu-items.ps1"           # reconcile top-bar links
  "patch-page-content.ps1"         # per-page copy singletons (homepage/koty/aktualnosci/wesprzyj/kontakt)
  "patch-labels.ps1"               # Polish labels (must run after all collections exist)
)

foreach ($patch in $patches) {
  Write-Host "-- $patch"
  try {
    & "$PSScriptRoot/$patch" -DirectusUrl $DirectusUrl -Email $Email -Password $Password
  } catch {
    Write-Host ""
    Write-Host "FAILED $patch - $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   Fix the issue above, then re-run: .\directus\migrate.ps1"
    exit 1
  }
  Write-Host ""
}

Write-Host "Migrate complete!" -ForegroundColor Green
Write-Host "   If you added new fields, restart Directus to flush its schema cache:"
Write-Host "     docker compose -f docker-compose.dev.yml restart directus"
