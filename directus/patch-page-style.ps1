# ── Patch page_style collection + fields ─────────────────────────────────────
# Mirror of patch-page-style.sh.
# Adds the page_style collection + theme field + public read permission. Removes
# the old page_style colour pickers together with their saved values.
#
# Usage:
#   .\directus\patch-page-style.ps1
#   .\directus\patch-page-style.ps1 -DirectusUrl "https://..." -Email "..." -Password "..."

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

Write-Host ""
Write-Host "patch-page-style.ps1"
Write-Host "   Target: $DirectusUrl"
Write-Host ""

$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

# Emoji trait choices — mirrors the EMOJI_CHOICES array in the bash script.
$emojiChoices = @(
  @{ text = "🐾 Ogólne";                value = "🐾" }
  @{ text = "❤️ Łagodny";               value = "❤️" }
  @{ text = "⭐ Wyjątkowy";             value = "⭐" }
  @{ text = "🏠 Tylko dom";             value = "🏠" }
  @{ text = "🌿 Spokojny";              value = "🌿" }
  @{ text = "👁️ Jednooki";              value = "👁️" }
  @{ text = "🦯 Ślepy";                 value = "🦯" }
  @{ text = "🔇 Głuchy";                value = "🔇" }
  @{ text = "🦠 FIV+";                  value = "🦠" }
  @{ text = "🩸 FeLV+";                 value = "🩸" }
  @{ text = "💊 Leczenie przewlekłe";   value = "💊" }
  @{ text = "🍽️ Dieta specjalna";       value = "🍽️" }
  @{ text = "🏥 Po operacji";           value = "🏥" }
  @{ text = "🩺 Pod opieką wet.";       value = "🩺" }
  @{ text = "♀️ Kotka";                 value = "♀️" }
  @{ text = "♂️ Kocur";                 value = "♂️" }
  @{ text = "👶 Przyjazny dzieciom";    value = "👶" }
  @{ text = "🐶 Przyjazny psom";        value = "🐶" }
  @{ text = "🐱 Przyjazny kotom";       value = "🐱" }
  @{ text = "🫣 Nieśmiały";             value = "🫣" }
  @{ text = "🌈 Za tęczowym mostem";    value = "🌈" }
  @{ text = "🎀 Senior";                value = "🎀" }
  @{ text = "🐣 Kocię";                 value = "🐣" }
  @{ text = "🛋️ Kanapowiec";            value = "🛋️" }
  @{ text = "🌙 Nocny marek";           value = "🌙" }
  @{ text = "🎾 Aktywny";               value = "🎾" }
  @{ text = "🤗 Towarzyski";            value = "🤗" }
  @{ text = "😿 Wymaga cierpliwości";   value = "😿" }
  @{ text = "✂️ Wykastrowany";          value = "✂️" }
  @{ text = "💉 Szczepiony";            value = "💉" }
  @{ text = "🏷️ Zaczipowany";           value = "🏷️" }
)

# ── 1. Create page_style collection ──────────────────────────────────────────
Write-Host ""
Write-Host "=== 1. page_style collection ==="
Add-CollectionIfMissing -Ctx $ctx -Collection "page_style" -Payload @{
  collection = "page_style"
  meta       = @{
    icon             = "palette"
    note             = "Styl strony – motyw kolorystyczny i rozmiar tekstu (singleton)"
    display_template = "Styl strony"
    singleton        = $true
    translations     = @(@{ language = "pl-PL"; translation = "Styl strony" })
  }
  schema     = @{ name = "page_style" }
}

# ── 2. Theme field, legacy colour cleanup ────────────────────────────────────
Write-Host ""
Write-Host "=== 2. page_style fields ==="

# Theme choices are defined once, in schema-snapshot.json. Update-Field refreshes
# the dropdown on instances where the field already exists.
$snapshot   = Get-Content "$PSScriptRoot/schema-snapshot.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$themeField = $snapshot.fields | Where-Object { $_.collection -eq "page_style" -and $_.field -eq "theme" }
$themePayload = @{
  field  = $themeField.field
  type   = $themeField.type
  schema = $themeField.schema
  meta   = $themeField.meta
}
Add-FieldIfMissing -Ctx $ctx -Collection "page_style" -Field "theme" -Payload $themePayload
Update-Field       -Ctx $ctx -Collection "page_style" -Field "theme" -Payload $themePayload

# Free-form colour pickers replaced by themes. Removes their saved values too.
$legacyColorFields = @(
  "primary_color", "secondary_color", "accent_color", "background_color", "text_color",
  "nav_background_color", "footer_background_color", "surface_color", "surface_alt_color"
)
foreach ($f in $legacyColorFields) {
  Remove-FieldIfExists -Ctx $ctx -Collection "page_style" -Field $f
}

# Legacy font fields removed from older installs.
Remove-FieldIfExists -Ctx $ctx -Collection "page_style" -Field "page_font"
Remove-FieldIfExists -Ctx $ctx -Collection "page_style" -Field "heading_font"
Remove-FieldIfExists -Ctx $ctx -Collection "page_style" -Field "nav_font"

Add-FieldIfMissing -Ctx $ctx -Collection "page_style" -Field "base_font_size" -Payload @{
  field  = "base_font_size"
  type   = "integer"
  schema = @{ is_nullable = $true; default_value = 16 }
  meta   = @{
    interface    = "input-integer"
    note         = "Bazowy rozmiar tekstu strony w px (nagłówki pozostają w Amatic SC)."
    width        = "half"
    translations = @(@{ language = "pl-PL"; translation = "Bazowy rozmiar tekstu (px)" })
  }
}

# ── 3. Seed page_style singleton with defaults ───────────────────────────────
Write-Host ""
Write-Host "=== 3. Seed page_style defaults ==="
$existing = Invoke-Directus -Ctx $ctx -Method GET -Path "/items/page_style"
$hasData = $existing -and $existing.data -and $existing.data.id
if ($hasData) {
  WARN "page_style record already exists — skipping seed"
} else {
  Set-Singleton -Ctx $ctx -Collection "page_style" -Payload @{ base_font_size = 16 }
}

# ── 4. cat_traits.icon → emoji dropdown ──────────────────────────────────────
Write-Host ""
Write-Host "=== 4. cat_traits.icon → emoji dropdown ==="
Update-Field -Ctx $ctx -Collection "cat_traits" -Field "icon" -Payload @{
  meta = @{
    interface    = "select-dropdown"
    options      = @{ choices = $emojiChoices; allowOther = $true }
    note         = "Wybierz emoji z listy lub wpisz własne"
    width        = "half"
    translations = @(@{ language = "pl-PL"; translation = "Ikona (emoji)" })
  }
}

# ── 5. Public read on page_style ────────────────────────────────────────────
Write-Host ""
Write-Host "=== 5. Public read permission for page_style ==="
Grant-PublicRead -Ctx $ctx -Collections @("page_style")

Write-Host ""
Write-Host "=== Done! ===" -ForegroundColor Green
Write-Host "  page_style collection created + seeded with defaults"
Write-Host "  cat_traits.icon now shows emoji picker"
Write-Host "  Next: go to $DirectusUrl/admin → Styl strony"
