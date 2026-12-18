# ── Import cats from posortowane_koty/ into Directus ────────────────────────
# Thin wrapper around import-cats.mjs (Node 18+). Mirror of import-cats.sh.
#
# Usage (local):
#   .\directus\import-cats.ps1
#
# Usage (Render):
#   $env:DIRECTUS_URL = "https://ja-pacze-sercem-cms.onrender.com"
#   $env:DIRECTUS_EMAIL = "admin@..."
#   $env:DIRECTUS_PASSWORD = "yourpass"
#   .\directus\import-cats.ps1
#
# Flags (environment variables):
#   $env:OVERWRITE = "1"   update existing cats instead of skipping
#   $env:DRY_RUN   = "1"   preview what would happen, don't write
#   $env:DEBUG     = "1"   print stack traces on failure

param()

$ErrorActionPreference = "Stop"

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Write-Host "Node.js is required (Node 18+). Install from https://nodejs.org/" -ForegroundColor Red
  exit 1
}

$major = [int](& node -e 'process.stdout.write(String(process.versions.node.split(".")[0]))')
if ($major -lt 18) {
  Write-Host "Node 18+ required (found v$(& node -v))" -ForegroundColor Red
  exit 1
}

& node (Join-Path $PSScriptRoot "import-cats.mjs")
exit $LASTEXITCODE
