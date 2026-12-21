# =============================================================================
# directus/bootstrap.ps1
# One-shot fresh-clone bootstrap on Windows. Mirror of bootstrap.sh.
#
# Usage:
#   .\directus\bootstrap.ps1
#   .\directus\bootstrap.ps1 -SkipImport
#   .\directus\bootstrap.ps1 -Email you@email.com -Password pw
# =============================================================================

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             }),
  [switch]$SkipImport
)

$ErrorActionPreference = "Stop"
$scriptDir = $PSScriptRoot

Write-Host ""
Write-Host "Bootstrap - fresh install"
Write-Host ""

Write-Host "-- 1/5 -- schema + permissions + singletons"
& "$scriptDir/setup.ps1" -DirectusUrl $DirectusUrl -Email $Email -Password $Password

Write-Host ""
Write-Host "-- 2/5 -- menu items"
& "$scriptDir/patch-menu-items.ps1" -DirectusUrl $DirectusUrl -Email $Email -Password $Password

Write-Host ""
Write-Host "-- 3/5 -- page content singletons"
& "$scriptDir/patch-page-content.ps1" -DirectusUrl $DirectusUrl -Email $Email -Password $Password

Write-Host ""
Write-Host "-- 4/5 -- demo content"
& "$scriptDir/seed.ps1" -DirectusUrl $DirectusUrl -Email $Email -Password $Password

$importPath = Join-Path (Split-Path $scriptDir -Parent) "posortowane_koty"
if (-not $SkipImport -and (Test-Path $importPath)) {
  Write-Host ""
  Write-Host "-- 5/5 -- importing cats from posortowane_koty/"
  try {
    & "$scriptDir/import-cats.ps1"
  } catch {
    Write-Host "   (import-cats failed - re-run manually if needed)" -ForegroundColor Yellow
  }
} else {
  Write-Host ""
  Write-Host "-- 5/5 -- skipping cat import (-SkipImport or folder missing)"
}

Write-Host ""
Write-Host "Bootstrap complete!" -ForegroundColor Green
Write-Host "   Next: create frontend\.env.local with DIRECTUS_TOKEN, then npm run dev"
