# ── Add forever_home_photos collection ───────────────────────────────────────
# Mirror of patch-forever-home-photos.sh.
#
# Usage:
#   .\directus\patch-forever-home-photos.ps1

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

Write-Host ""
Write-Host "Patch forever_home_photos"
Write-Host "   Target: $DirectusUrl"
Write-Host ""

$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

# ── 1. Collection ────────────────────────────────────────────────────────────
Add-CollectionIfMissing -Ctx $ctx -Collection "forever_home_photos" -Payload @{
  collection = "forever_home_photos"
  meta       = @{
    icon             = "home"
    note             = "Zdjęcia kotów w domach stałych"
    display_template = "{{caption}}"
    sort_field       = $null
  }
  schema     = @{ name = "forever_home_photos" }
}

# Keep collection meta in sync (idempotent).
Invoke-Directus -Ctx $ctx -Method PATCH -Path "/collections/forever_home_photos" -Body @{
  meta = @{
    icon             = "home"
    note             = "Zdjęcia kotów w domach stałych"
    display_template = "{{caption}}"
    sort_field       = $null
  }
} | Out-Null
OK "forever_home_photos collection meta refreshed"

# ── 2. Fields ────────────────────────────────────────────────────────────────
Add-FieldIfMissing -Ctx $ctx -Collection "forever_home_photos" -Field "cat" -Payload @{
  field  = "cat"
  type   = "uuid"
  schema = @{ is_nullable = $true; foreign_key_table = "cats"; foreign_key_column = "id" }
  meta   = @{
    interface    = "select-dropdown-m2o"
    width        = "half"
    translations = @(@{ language = "pl-PL"; translation = "Kot" })
  }
}

Add-FieldIfMissing -Ctx $ctx -Collection "forever_home_photos" -Field "photo" -Payload @{
  field  = "photo"
  type   = "uuid"
  schema = @{ is_nullable = $true; foreign_key_table = "directus_files"; foreign_key_column = "id" }
  meta   = @{
    interface    = "file-image"
    width        = "half"
    translations = @(@{ language = "pl-PL"; translation = "Zdjęcie" })
  }
}

Add-FieldIfMissing -Ctx $ctx -Collection "forever_home_photos" -Field "caption" -Payload @{
  field  = "caption"
  type   = "string"
  schema = @{ is_nullable = $true }
  meta   = @{
    interface    = "input"
    translations = @(@{ language = "pl-PL"; translation = "Podpis" })
  }
}

Add-FieldIfMissing -Ctx $ctx -Collection "forever_home_photos" -Field "published_at" -Payload @{
  field  = "published_at"
  type   = "timestamp"
  schema = @{ is_nullable = $true }
  meta   = @{
    interface    = "datetime"
    width        = "half"
    translations = @(@{ language = "pl-PL"; translation = "Data publikacji" })
  }
}

Remove-FieldIfExists -Ctx $ctx -Collection "forever_home_photos" -Field "sort"

# ── 3. Relations ─────────────────────────────────────────────────────────────
Ensure-Relation -Ctx $ctx -Collection "forever_home_photos" -Field "cat"   -RelatedCollection "cats"           -OnDelete "SET NULL"
Ensure-Relation -Ctx $ctx -Collection "forever_home_photos" -Field "photo" -RelatedCollection "directus_files" -OnDelete "SET NULL"

# ── 4. Public read permission ────────────────────────────────────────────────
Grant-PublicRead -Ctx $ctx -Collections @("forever_home_photos")

Write-Host ""
Write-Host "=== Done! ===" -ForegroundColor Green
Write-Host "  forever_home_photos collection is ready"
Write-Host "  Run .\directus\patch-labels.ps1 if you want Polish labels refreshed"
