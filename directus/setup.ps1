# =============================================================================
# directus/setup.ps1
# Full one-shot setup: schema → extra fields → permissions → seed singletons
# Mirror of setup.sh. Idempotent — safe to re-run.
#
# Usage:
#   .\directus\setup.ps1
#   .\directus\setup.ps1 -DirectusUrl "https://..." -Email "..." -Password "..."
# =============================================================================

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

Write-Host ""
Write-Host "=== 1. Authenticating ==="
$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

# ── 2. Apply schema snapshot ─────────────────────────────────────────────────
Write-Host ""
Write-Host "=== 2. Applying schema snapshot ==="

$snapshotPath = Join-Path $PSScriptRoot "schema-snapshot.json"
if (-not (Test-Path $snapshotPath)) {
  FAIL "schema-snapshot.json not found at $snapshotPath"
  exit 1
}

$allCollections = (Invoke-Directus -Ctx $ctx -Method GET -Path "/collections").data
$userCollections = @($allCollections | Where-Object { -not $_.collection.StartsWith("directus_") })
Write-Host "  Existing user collections: $($userCollections.Count)"

if ($userCollections.Count -ge 10) {
  WARN "Collections already exist ($($userCollections.Count) found) – skipping schema/apply to preserve data"
  WARN "To force re-apply: docker compose -f docker-compose.dev.yml down -v; docker compose -f docker-compose.dev.yml up -d; .\directus\setup.ps1"
} else {
  # /schema/diff accepts the raw snapshot body. Send as UTF-8 bytes so PS 5.1
  # doesn't ISO-8859-1-encode Polish field notes/translations in-flight.
  $snapshotJson  = Get-Content $snapshotPath -Raw
  $snapshotBytes = [System.Text.Encoding]::UTF8.GetBytes($snapshotJson)
  $diffResp = Invoke-RestMethod -Uri "$DirectusUrl/schema/diff" -Method POST `
    -Headers $ctx.Headers -ContentType "application/json; charset=utf-8" `
    -Body $snapshotBytes
  $diff = $diffResp.data

  $colCount   = @($diff.diff.collections).Count
  $fieldCount = @($diff.diff.fields).Count

  # Safety check: refuse if diff wants to DELETE collections
  $delCount = @($diff.diff.collections | Where-Object {
    $_.diff | Where-Object { $_.kind -eq "D" }
  }).Count
  if ($delCount -gt 0) {
    FAIL "Schema diff wants to DELETE $delCount collections — aborting to prevent data loss!"
    FAIL "Do a full reset:  docker compose -f docker-compose.dev.yml down -v; docker compose -f docker-compose.dev.yml up -d; .\directus\setup.ps1"
    exit 1
  }

  if ($colCount -eq 0 -and $fieldCount -eq 0) {
    WARN "Schema already up to date – skipping apply"
  } else {
    $applyBody  = $diff | ConvertTo-Json -Depth 50 -Compress
    $applyBytes = [System.Text.Encoding]::UTF8.GetBytes($applyBody)
    Invoke-RestMethod -Uri "$DirectusUrl/schema/apply" -Method POST `
      -Headers $ctx.Headers -ContentType "application/json; charset=utf-8" `
      -Body $applyBytes | Out-Null
    OK "Schema applied ($colCount collection diffs, $fieldCount field diffs)"
  }
  Start-Sleep -Seconds 2
}

# ── 3. Ensure individual fields exist ────────────────────────────────────────
Write-Host ""
Write-Host "=== 3. Ensuring individual fields exist ==="

# Remove legacy font pickers from older installs
Remove-FieldIfExists -Ctx $ctx -Collection "page_style" -Field "page_font"
Remove-FieldIfExists -Ctx $ctx -Collection "page_style" -Field "heading_font"
Remove-FieldIfExists -Ctx $ctx -Collection "page_style" -Field "nav_font"

Add-FieldIfMissing -Ctx $ctx -Collection "page_style" -Field "base_font_size" -Payload @{
  field  = "base_font_size"
  type   = "integer"
  schema = @{ is_nullable = $true; default_value = 16 }
  meta   = @{
    interface    = "input-integer"
    note         = "Bazowy rozmiar tekstu strony w px (nagłówki pozostają w Amatic SC)"
    width        = "half"
    translations = @(@{ language = "pl-PL"; translation = "Bazowy rozmiar tekstu (px)" })
  }
}

Add-FieldIfMissing -Ctx $ctx -Collection "site_settings" -Field "not_found_image" -Payload @{
  field  = "not_found_image"
  type   = "uuid"
  schema = @{
    is_nullable        = $true
    foreign_key_table  = "directus_files"
    foreign_key_column = "id"
  }
  meta   = @{
    interface    = "file-image"
    note         = "Opcjonalny obrazek na stronę 404 - gdy pusty, pozostaje domyślne emoji"
    translations = @(@{ language = "pl-PL"; translation = "Obrazek strony 404" })
  }
}

# ── 4. Public read permissions ───────────────────────────────────────────────
Write-Host ""
Write-Host "=== 4. Granting public read permissions ==="

Grant-PublicRead -Ctx $ctx -Collections @(
  "directus_files", "cats", "cats_files", "cats_traits", "cat_traits", "forever_home_photos",
  "news", "pages", "menu_items", "social_links", "site_settings",
  "adoption_questions", "support_methods", "partners", "documents", "page_style"
)

# ── 5. Verify public access ──────────────────────────────────────────────────
Write-Host ""
Write-Host "=== 5. Verifying public access ==="
Start-Sleep -Seconds 1
try {
  $null = Invoke-RestMethod -Uri "$DirectusUrl/items/cats?limit=1&fields=id"
  OK "Public access to 'cats' works"
} catch {
  FAIL "Public access still blocked: $($_.Exception.Message)"
}

# ── 6. Seed singletons ───────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== 6. Seeding singleton data ==="

Set-Singleton -Ctx $ctx -Collection "site_settings" -Payload @{
  site_name                   = "Ja Pacze Sercem"
  tagline                     = "Daj kotu dom na zawsze"
  banner_enabled              = $false
  banner_color                = "orange"
  cats_adopted_before_website = 47
  contact_form_enabled        = $true
  contact_email_visible       = $false
  founded_year                = 2020
}

Set-Singleton -Ctx $ctx -Collection "page_style" -Payload @{
  base_font_size = 16
}

Write-Host ""
Write-Host "=== Setup complete! ===" -ForegroundColor Green
Write-Host "  Directus admin: $DirectusUrl/admin"
Write-Host "  Login:          $Email / $Password"
Write-Host ""
Write-Host "  Next: .\directus\seed.ps1 to add sample content"
