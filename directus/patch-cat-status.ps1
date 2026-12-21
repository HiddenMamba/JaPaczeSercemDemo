# ── Remove `reserved` from cats.status choices ───────────────────────────────
# Mirror of patch-cat-status.sh. Refactored to use Directus.Common so it
# inherits the UTF-8 body encoding fix (older inline Invoke-RestMethod calls
# mangled Polish choice labels like "Dostępny" on PowerShell 5.1).
#
# Usage:
#   .\directus\patch-cat-status.ps1

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

Write-Host ""
Write-Host "Patch cats.status - remove reserved"
Write-Host "   Target: $DirectusUrl"
Write-Host ""

$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

# Rewrite the status choices sans `reserved`.
Update-Field -Ctx $ctx -Collection "cats" -Field "status" -Payload @{
  meta = @{
    options = @{
      choices = @(
        @{ text = "Dostępny";           value = "available"   }
        @{ text = "W trakcie leczenia"; value = "inTreatment" }
        @{ text = "Adopcja wirtualna";  value = "virtual"     }
        @{ text = "Adoptowany";         value = "adopted"     }
        @{ text = "Za tęczowym mostem"; value = "rainbow"     }
      )
    }
  }
}

# Any cats stuck with status=reserved get bumped to `available`.
$reserved = (Invoke-Directus -Ctx $ctx -Method GET -Path "/items/cats?filter[status][_eq]=reserved&fields=id&limit=-1").data
if ($reserved -and $reserved.Count -gt 0) {
  foreach ($cat in $reserved) {
    Invoke-Directus -Ctx $ctx -Method PATCH -Path "/items/cats/$($cat.id)" -Body @{ status = "available" } | Out-Null
    OK "Updated cat $($cat.id) to available"
  }
} else {
  WARN "No cats with reserved status found"
}

Write-Host ""
