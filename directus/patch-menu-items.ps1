# ── Patch menu_items on an existing Directus instance ────────────────────────
# PowerShell mirror of patch-menu-items.sh — same DESIRED list, same URL
# normalisation (strip leading/trailing slash + lowercase), same idempotency.
#
# Local usage:
#   .\directus\patch-menu-items.ps1
#
# Against Render:
#   .\directus\patch-menu-items.ps1 `
#     -DirectusUrl "https://ja-pacze-sercem-cms.onrender.com" `
#     -Email "admin@example.com" `
#     -Password "yourpass"

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

Write-Host ""
Write-Host "Patch menu_items"
Write-Host "   Target: $DirectusUrl"
Write-Host ""

$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

# Items in the desired top-bar order. Keep in sync with Navbar.tsx DEFAULT_ITEMS.
$desired = @(
  [pscustomobject]@{ url = "/o-nas";                    label = "O nas";                 order = 1 },
  [pscustomobject]@{ url = "/aktualnosci";              label = "Aktualności";           order = 2 },
  [pscustomobject]@{ url = "/koty-w-domach-stalych";    label = "Koty w domach stałych"; order = 3 },
  [pscustomobject]@{ url = "/koty-za-teczowym-mostem";  label = "Za tęczowym mostem";    order = 4 },
  [pscustomobject]@{ url = "/kontakt";                  label = "Kontakt";               order = 5 },
  [pscustomobject]@{ url = "/wesprzyj-nas";             label = "Wesprzyj nas";          order = 6 }
)

# Pull current items once so we don't hit the API in a loop.
$currentResp = Invoke-Directus -Ctx $ctx -Method GET -Path "/items/menu_items?fields=id,url,order&limit=-1"
$current = @($currentResp.data)

function Get-NormalizedUrl([string]$u) {
  return ($u -replace '^/+|/+$', '').ToLower()
}

foreach ($item in $desired) {
  $want     = Get-NormalizedUrl $item.url
  $existing = $current | Where-Object { (Get-NormalizedUrl $_.url) -eq $want } | Select-Object -First 1
  $body     = @{ label = $item.label; order = $item.order; open_in_new_tab = $false }

  if ($existing) {
    # Keep label/order in sync so re-runs correct drift.
    Invoke-Directus -Ctx $ctx -Method PATCH -Path "/items/menu_items/$($existing.id)" -Body $body | Out-Null
    OK "updated $($item.url) (order=$($item.order))"
  } else {
    $body.url = $item.url
    Invoke-Directus -Ctx $ctx -Method POST -Path "/items/menu_items" -Body $body | Out-Null
    OK "created $($item.url) (order=$($item.order))"
  }
}

Write-Host ""
Write-Host "Done."
