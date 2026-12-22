# ── Patch site_settings — add newer optional fields ─────────────────────────
# Mirror of patch-site-settings.sh. Adds not_found_image + relation to
# directus_files and removes the retired banner_color and contact_form_enabled
# fields.
#
# Usage:
#   .\directus\patch-site-settings.ps1

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

Write-Host ""
Write-Host "Patch site_settings"
Write-Host "   Target: $DirectusUrl"
Write-Host ""

$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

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

# Idempotent refresh of the field meta (noop if nothing changed).
Update-Field -Ctx $ctx -Collection "site_settings" -Field "not_found_image" -Payload @{
  schema = @{ is_nullable = $true }
  meta   = @{
    interface    = "file-image"
    note         = "Opcjonalny obrazek na stronę 404 - gdy pusty, pozostaje domyślne emoji"
    translations = @(@{ language = "pl-PL"; translation = "Obrazek strony 404" })
  }
}

Ensure-Relation -Ctx $ctx `
  -Collection "site_settings" -Field "not_found_image" `
  -RelatedCollection "directus_files" -OnDelete "SET NULL"

# The banner now follows the site theme (page_style.theme).
Remove-FieldIfExists -Ctx $ctx -Collection "site_settings" -Field "banner_color"

Update-Field -Ctx $ctx -Collection "site_settings" -Field "contact_email_visible" -Payload @{
  type   = "boolean"
  schema = @{ default_value = $true }
  meta   = @{
    interface = "boolean"
    note      = "Pokazuj adres e-mail na stronie Kontakt i w formularzu adopcyjnym"
  }
}

# The contact form was replaced by the public address. The visibility switch did
# nothing until now, so turn it on once, while the old form switch still exists;
# later runs keep whatever the editor chose.
if (Test-Field -Ctx $ctx -Collection "site_settings" -Field "contact_form_enabled") {
  Set-Singleton -Ctx $ctx -Collection "site_settings" -Payload @{ contact_email_visible = $true }
}
Remove-FieldIfExists -Ctx $ctx -Collection "site_settings" -Field "contact_form_enabled"

# Field definitions live in schema-snapshot.json.
$snapshot = Get-Content "$PSScriptRoot/schema-snapshot.json" -Raw -Encoding UTF8 | ConvertFrom-Json
foreach ($f in @("contact_phone_visible", "contact_phone")) {
  $def = $snapshot.fields | Where-Object { $_.collection -eq "site_settings" -and $_.field -eq $f }
  Add-FieldIfMissing -Ctx $ctx -Collection "site_settings" -Field $f -Payload @{
    field  = $def.field
    type   = $def.type
    schema = $def.schema
    meta   = $def.meta
  }
}

Write-Host ""
Write-Host "=== Done! ===" -ForegroundColor Green
Write-Host "  site_settings is updated"
Write-Host "  Run .\directus\patch-labels.ps1 if you want labels refreshed"
