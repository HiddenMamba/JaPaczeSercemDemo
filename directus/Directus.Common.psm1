# =============================================================================
# directus/Directus.Common.psm1
# Shared helpers for the PowerShell patch/seed scripts. Mirrors the inline
# bash helpers in patch-*.sh so the two toolchains behave identically.
#
# Usage from a .ps1 file in this folder:
#   Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"
#   $ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password
#   Add-FieldIfMissing -Ctx $ctx -Collection "site_settings" -Field "foo" -Payload @{ ... }
# =============================================================================

# Colour helpers – only ANSI when the host supports it (Windows Terminal, VS
# Code, modern PowerShell). Falls back to plain text on legacy consoles.
function _supportsAnsi { $Host.UI.SupportsVirtualTerminal }
function OK    { param($msg) if (_supportsAnsi) { Write-Host "  `e[32m✓`e[0m $msg" } else { Write-Host "  [OK] $msg" } }
function WARN  { param($msg) if (_supportsAnsi) { Write-Host "  `e[33m~`e[0m $msg" } else { Write-Host "  [--] $msg" } }
function FAIL  { param($msg) if (_supportsAnsi) { Write-Host "  `e[31m✗`e[0m $msg" } else { Write-Host "  [!!] $msg" } }

function Connect-Directus {
  param(
    [Parameter(Mandatory)][string]$DirectusUrl,
    [Parameter(Mandatory)][string]$Email,
    [Parameter(Mandatory)][string]$Password
  )
  try {
    # Send body as UTF-8 bytes so PS 5.1 doesn't mangle non-ASCII characters
    # on the way out (passwords with Polish diacritics, etc.).
    $loginJson  = @{ email = $Email; password = $Password } | ConvertTo-Json -Compress
    $loginBytes = [System.Text.Encoding]::UTF8.GetBytes($loginJson)
    $resp = Invoke-RestMethod -Uri "$DirectusUrl/auth/login" -Method POST `
      -ContentType "application/json; charset=utf-8" `
      -Body $loginBytes
  } catch {
    FAIL "Login failed at $DirectusUrl – check DIRECTUS_EMAIL / DIRECTUS_PASSWORD. ($($_.Exception.Message))"
    exit 1
  }
  if (-not $resp.data.access_token) {
    FAIL "Login returned no access token"
    exit 1
  }
  OK "Authenticated as $Email"
  return @{
    Url     = $DirectusUrl
    Token   = $resp.data.access_token
    Headers = @{ Authorization = "Bearer $($resp.data.access_token)" }
  }
}

function Invoke-Directus {
  <#
    Thin wrapper around Invoke-RestMethod that:
      – adds the Authorization header
      – uses UTF-8 content type (Polish characters)
      – returns $null instead of throwing on 403/404 so callers can branch
  #>
  param(
    [Parameter(Mandatory)]$Ctx,
    [Parameter(Mandatory)][string]$Method,
    [Parameter(Mandatory)][string]$Path,
    $Body = $null
  )
  $uri    = "$($Ctx.Url)$Path"
  $params = @{
    Uri         = $uri
    Method      = $Method
    Headers     = $Ctx.Headers
    ContentType = "application/json; charset=utf-8"
  }
  if ($null -ne $Body) {
    # PowerShell 5.1's ConvertTo-Json unwraps single-element arrays into a
    # bare object, which breaks batch endpoints like POST /permissions that
    # require a JSON array. Defeat the unwrap with the unary comma operator.
    $json = if ($Body -is [array]) {
      ,$Body | ConvertTo-Json -Depth 20 -Compress
    } else {
      $Body | ConvertTo-Json -Depth 20 -Compress
    }

    # PowerShell 5.1 serialises string -Body values as ISO-8859-1 regardless
    # of what charset we declare in -ContentType, which mangles Polish
    # diacritics (Aktualności -> Aktualnoœci). Encode to UTF-8 bytes ourselves
    # so the wire representation matches the declared charset on EVERY
    # PowerShell version.
    $params.Body = [System.Text.Encoding]::UTF8.GetBytes($json)
  }
  try {
    return Invoke-RestMethod @params
  } catch {
    # Suppress 403/404 so helpers like Test-Field can detect "not found" cleanly.
    $status = $_.Exception.Response.StatusCode.value__
    if ($status -in 403, 404) { return $null }
    throw
  }
}

function Test-Field {
  param($Ctx, [string]$Collection, [string]$Field)
  $r = Invoke-Directus -Ctx $Ctx -Method GET -Path "/fields/$Collection/$Field"
  return [bool]($r -and $r.data)
}

function Test-Collection {
  param($Ctx, [string]$Collection)
  $r = Invoke-Directus -Ctx $Ctx -Method GET -Path "/collections/$Collection"
  return [bool]($r -and $r.data)
}

function Test-Relation {
  param($Ctx, [string]$Collection, [string]$Field)
  $r = Invoke-Directus -Ctx $Ctx -Method GET -Path "/relations/$Collection/$Field"
  return [bool]($r -and $r.data)
}

function Add-FieldIfMissing {
  param($Ctx, [string]$Collection, [string]$Field, [hashtable]$Payload)
  if (Test-Field -Ctx $Ctx -Collection $Collection -Field $Field) {
    WARN "${Collection}.${Field} already exists"
    return
  }
  try {
    $r = Invoke-Directus -Ctx $Ctx -Method POST -Path "/fields/$Collection" -Body $Payload
    if ($r.data) { OK "${Collection}.${Field} created" } else { FAIL "${Collection}.${Field}: no data in response" }
  } catch {
    FAIL "${Collection}.${Field}: $($_.Exception.Message)"
    throw
  }
}

function Update-Field {
  param($Ctx, [string]$Collection, [string]$Field, [hashtable]$Payload)
  try {
    $r = Invoke-Directus -Ctx $Ctx -Method PATCH -Path "/fields/$Collection/$Field" -Body $Payload
    if ($r.data) { OK "${Collection}.${Field} updated" } else { FAIL "${Collection}.${Field}: no data in response" }
  } catch {
    FAIL "${Collection}.${Field} update failed: $($_.Exception.Message)"
    throw
  }
}

function Remove-FieldIfExists {
  param($Ctx, [string]$Collection, [string]$Field)
  if (-not (Test-Field -Ctx $Ctx -Collection $Collection -Field $Field)) {
    WARN "${Collection}.${Field} already removed"
    return
  }
  try {
    Invoke-Directus -Ctx $Ctx -Method DELETE -Path "/fields/$Collection/$Field" | Out-Null
    OK "${Collection}.${Field} removed"
  } catch {
    FAIL "${Collection}.${Field} removal failed: $($_.Exception.Message)"
    throw
  }
}

function Add-CollectionIfMissing {
  param($Ctx, [string]$Collection, [hashtable]$Payload)
  if (Test-Collection -Ctx $Ctx -Collection $Collection) {
    WARN "$Collection collection already exists"
    return
  }
  try {
    $r = Invoke-Directus -Ctx $Ctx -Method POST -Path "/collections" -Body $Payload
    if ($r.data) { OK "$Collection collection created" } else { FAIL "${Collection}: no data in response" }
  } catch {
    FAIL "$Collection creation failed: $($_.Exception.Message)"
    throw
  }
}

function Set-Singleton {
  <#
    Directus 11: PATCH /items/<singleton> upserts whether the row exists or not.
  #>
  param($Ctx, [string]$Collection, [hashtable]$Payload)
  try {
    $r = Invoke-Directus -Ctx $Ctx -Method PATCH -Path "/items/$Collection" -Body $Payload
    if ($r.data) { OK "$Collection seeded" } else { FAIL "${Collection}: no data in response" }
  } catch {
    FAIL "$Collection failed: $($_.Exception.Message)"
    throw
  }
}

function Grant-PublicRead {
  <#
    Finds the first non-admin policy (the public one) and grants read on the
    given collection. Idempotent – a duplicate POST returns a validation error
    which we treat as a warning.
  #>
  param($Ctx, [string[]]$Collections)
  $policies = Invoke-Directus -Ctx $Ctx -Method GET -Path "/policies?fields=id,name,admin_access&limit=20"
  $public = $policies.data | Where-Object { -not $_.admin_access } | Select-Object -First 1
  if (-not $public) { FAIL "Could not find public policy"; return }
  OK "Public policy: $($public.id)"

  $payload = @()
  foreach ($col in $Collections) {
    $payload += @{ policy = $public.id; collection = $col; action = "read"; fields = @("*") }
  }
  try {
    $r = Invoke-Directus -Ctx $Ctx -Method POST -Path "/permissions" -Body $payload
    OK "Granted public read on $($Collections.Count) collections"
  } catch {
    WARN "Permissions may already exist: $($_.Exception.Message)"
  }
}

function Ensure-Relation {
  param(
    $Ctx,
    [string]$Collection,
    [string]$Field,
    [string]$RelatedCollection,
    [string]$OnDelete = "SET NULL"
  )
  $payload = @{
    collection         = $Collection
    field              = $Field
    related_collection = $RelatedCollection
    schema             = @{ on_delete = $OnDelete }
    meta               = @{
      many_collection          = $Collection
      many_field               = $Field
      one_collection           = $RelatedCollection
      one_field                = $null
      one_collection_field     = $null
      one_allowed_collections  = $null
      junction_field           = $null
      sort_field               = $null
      one_deselect_action      = "nullify"
    }
  }
  if (Test-Relation -Ctx $Ctx -Collection $Collection -Field $Field) {
    $r = Invoke-Directus -Ctx $Ctx -Method PATCH -Path "/relations/$Collection/$Field" -Body $payload
    OK "$Collection.$Field relation updated"
  } else {
    $r = Invoke-Directus -Ctx $Ctx -Method POST -Path "/relations" -Body $payload
    OK "$Collection.$Field relation created"
  }
}

Export-ModuleMember -Function `
  OK, WARN, FAIL, `
  Connect-Directus, Invoke-Directus, `
  Test-Field, Test-Collection, Test-Relation, `
  Add-FieldIfMissing, Update-Field, Remove-FieldIfExists, `
  Add-CollectionIfMissing, Set-Singleton, Grant-PublicRead, Ensure-Relation
