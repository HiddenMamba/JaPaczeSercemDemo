# ── Patch page_style collection + fields ─────────────────────────────────────
# Mirror of patch-page-style.sh.
# Safe incremental patch for existing Directus instances. Adds the page_style
# collection + colour/surface fields + public read permission without
# touching existing collections, data, or permissions.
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
    note             = "Styl strony – kolory i podstawowa typografia (singleton)"
    display_template = "Styl strony"
    singleton        = $true
    translations     = @(@{ language = "pl-PL"; translation = "Styl strony" })
  }
  schema     = @{ name = "page_style" }
}

# ── 2. Add page_style fields (DRY: driven by a table of field specs) ─────────
Write-Host ""
Write-Host "=== 2. page_style fields ==="

$colorFields = @(
  @{ field = "primary_color";           label = "Kolor główny";                      note = "Główny kolor marki – przyciski, akcenty" }
  @{ field = "secondary_color";         label = "Kolor pomocniczy";                  note = "Kolor pomocniczy – tła sekcji" }
  @{ field = "accent_color";            label = "Kolor akcentu";                     note = "Kolor akcentu – hover, ramki" }
  @{ field = "background_color";        label = "Kolor tła";                         note = "Kolor tła strony" }
  @{ field = "text_color";              label = "Kolor tekstu";                      note = "Kolor tekstu" }
  @{ field = "nav_background_color";    label = "Kolor tła nawigacji";               note = "Kolor tła nawigacji" }
  @{ field = "footer_background_color"; label = "Kolor tła stopki";                  note = "Kolor tła stopki" }
  @{ field = "surface_color";           label = "Kolor powierzchni (karty, formularze)"; note = "Kolor powierzchni kart i formularzy (domyślnie biały)" }
  @{ field = "surface_alt_color";       label = "Alternatywny kolor powierzchni";    note = "Alternatywny kolor powierzchni dla sekcji grupowanych" }
)

foreach ($c in $colorFields) {
  Add-FieldIfMissing -Ctx $ctx -Collection "page_style" -Field $c.field -Payload @{
    field  = $c.field
    type   = "string"
    schema = @{ is_nullable = $true }
    meta   = @{
      interface    = "select-color"
      note         = $c.note
      width        = "half"
      translations = @(@{ language = "pl-PL"; translation = $c.label })
    }
  }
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
