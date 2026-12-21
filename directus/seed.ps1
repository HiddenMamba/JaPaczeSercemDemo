# ── Directus Seed Script (PowerShell) ────────────────────────────────────────
# Seeds a fresh Directus instance with default Polish content.
# Run AFTER applying the schema snapshot via setup.ps1.
#
# Mirror of seed.sh — same content, same idempotency semantics.
#
# Usage:
#   .\directus\seed.ps1
#   .\directus\seed.ps1 -DirectusUrl "https://..." -Email "..." -Password "..."

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

Write-Host ""
Write-Host "Ja Pacze Sercem - Directus Seed"
Write-Host "   Target: $DirectusUrl"
Write-Host ""

$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

# ── Set admin user language to Polish ────────────────────────────────────────
$me = (Invoke-Directus -Ctx $ctx -Method GET -Path "/users/me").data
if ($me -and $me.id) {
  Invoke-Directus -Ctx $ctx -Method PATCH -Path "/users/$($me.id)" -Body @{ language = "pl-PL" } | Out-Null
  OK "Admin language set to Polish"
}

# ── Helper: POST only if collection is empty ─────────────────────────────────
function Add-IfEmpty {
  param([string]$Collection, [hashtable]$Data)
  $resp = Invoke-Directus -Ctx $ctx -Method GET -Path "/items/$Collection?aggregate[count]=id&limit=1"
  $count = 0
  if ($resp -and $resp.data -and $resp.data.Count -gt 0) {
    $count = [int]($resp.data[0].count.id)
  }
  if ($count -eq 0) {
    try {
      $r = Invoke-Directus -Ctx $ctx -Method POST -Path "/items/$Collection" -Body $Data
      if ($r.data) { OK $Collection } else { FAIL "$Collection : no data in response" }
    } catch {
      FAIL "$Collection : $($_.Exception.Message)"
    }
  } else {
    WARN "$Collection (skipped - already has data)"
  }
}

# ── Page Style ───────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Page Style ==="
Set-Singleton -Ctx $ctx -Collection "page_style" -Payload @{
  base_font_size          = 16
  primary_color           = $null
  secondary_color         = $null
  accent_color            = $null
  background_color        = $null
  text_color              = $null
  nav_background_color    = $null
  footer_background_color = $null
}

# ── Site Settings ────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Site Settings ==="
Set-Singleton -Ctx $ctx -Collection "site_settings" -Payload @{
  site_name                   = "Ja Pacze Sercem"
  tagline                     = "Daj kotu dom na zawsze"
  banner_enabled              = $true
  banner_text                 = "Adoptuj kota i daj mu dom na zawsze! Skontaktuj sie z nami juz dzis."
  banner_color                = "orange"
  founded_year                = 2020
  cats_adopted_before_website = 47
  contact_form_enabled        = $true
  contact_email_visible       = $false
  contact_email               = "japaczesercem@gmail.com"
}

# ── Cat Traits ───────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Cat Traits ==="
@(
  @{ icon = "🦠"; label = "FIV+" }
  @{ icon = "🫣"; label = "Nieśmiały" }
  @{ icon = "👁️"; label = "Jednooki" }
  @{ icon = "🍽️"; label = "Potrzebuje diety" }
  @{ icon = "💊"; label = "Leczenie przewlekle" }
  @{ icon = "🏠"; label = "Tylko dom" }
  @{ icon = "🐾"; label = "Przyjazny psom" }
  @{ icon = "👶"; label = "Przyjazny dzieciom" }
) | ForEach-Object { Add-IfEmpty -Collection "cat_traits" -Data $_ }

# ── Social Links ─────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Social Links ==="
@(
  @{ platform = "facebook";  url = "https://facebook.com";  icon = "facebook" }
  @{ platform = "instagram"; url = "https://instagram.com"; icon = "instagram" }
) | ForEach-Object { Add-IfEmpty -Collection "social_links" -Data $_ }

# ── Menu Items ───────────────────────────────────────────────────────────────
# Delegated to patch-menu-items.ps1 so there is ONE source of truth for the
# top-bar list. The patch script is idempotent and reconciles both empty and
# partially-seeded collections — same fix applied in seed.sh.
Write-Host ""
Write-Host "=== Menu Items ==="
try {
  & "$PSScriptRoot/patch-menu-items.ps1" -DirectusUrl $DirectusUrl -Email $Email -Password $Password *>$null
  OK "menu_items reconciled via patch-menu-items.ps1"
} catch {
  FAIL "menu_items patch failed — run: .\directus\patch-menu-items.ps1"
}

# ── Pages ────────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Pages ==="
@(
  @{
    slug    = "about"
    title   = "O nas"
    content = "<h2>Kim jestesmy?</h2><p>Jestesmy fundacja adopcyjna pomagajaca kotom znalezc domy pelne milosci. Od 2020 roku pomoglismy ponad 47 kotom znalezc nowe, kochajace rodziny.</p><h2>Nasza misja</h2><p>Wierzymy, ze kazdy kot zasługuje na bezpieczny dom, cieplo i milosc. Pracujemy z lokalnymi schroniskami i wolontariuszami, aby zapewnic kotom najlepsza opieke przed adopcja.</p>"
  }
  @{
    slug    = "contact"
    title   = "Kontakt"
    content = "<p>Masz pytanie dotyczace adopcji lub chcesz zostac wolontariuszem? Napisz do nas!</p><p>Odpowiadamy na wiadomosci w ciagu 24-48 godzin.</p>"
  }
  @{
    slug    = "partners"
    title   = "Partnerzy"
    content = "<p>Dziekujemy naszym partnerom i sponsorom za nieocenione wsparcie. Razem mozemy pomoc wiekszej liczbie kotow znalezc domy.</p>"
  }
  @{
    slug    = "adopcja-kotow"
    title   = "Adoptuj kota"
    content = "<p>Wszystkie nasze koty sa zaszczepione, wykastrowane i gotowe do znalezienia domu.</p>"
  }
  @{
    slug    = "aktualnosci"
    title   = "Aktualnosci"
    content = "<p>Historie, aktualizacje i ogloszenia z fundacji.</p>"
  }
  @{
    slug    = "support"
    title   = "Wesprzyj nas"
    content = "<p class=`"eyebrow`">Pomoz nam pomagac</p><p>Twoja pomoc pozwala nam opiekowac sie kotami i znajdowac im kochajace domy. Kazde wsparcie – duze czy male – ma znaczenie.</p>"
  }
) | ForEach-Object { Add-IfEmpty -Collection "pages" -Data $_ }

# ── News ─────────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== News ==="
@(
  @{
    slug         = "witamy-na-stronie"
    title        = "Witamy na nowej stronie Ja Pacze Sercem!"
    published_at = "2024-01-15T10:00:00Z"
    body         = "<p>Z radoscia ogłaszamy uruchomienie nowej strony internetowej fundacji Ja Pacze Sercem.</p>"
    excerpt      = "Uruchomilismy nowa strone internetowa!"
  }
  @{
    slug         = "jak-przygotowac-dom-na-przyjecie-kota"
    title        = "Jak przygotowac dom na przyjecie kota?"
    published_at = "2024-02-01T10:00:00Z"
    body         = "<h2>Pierwsze kroki</h2><p>Zanim kot trafi do Twojego domu, warto sie odpowiednio przygotowac.</p>"
    excerpt      = "Adopcja kota to wielka radosc, ale tez odpowiedzialnosc."
  }
  @{
    slug         = "historia-sukcesu-luna"
    title        = "Historia sukcesu: Luna znalazla dom!"
    published_at = "2024-03-10T10:00:00Z"
    body         = "<p>Z wielka radoscia informujemy, ze Luna znalazla wymarzony dom!</p>"
    excerpt      = "Luna, nasza lagodna szara kotka, znalazla wymarzony dom."
  }
) | ForEach-Object { Add-IfEmpty -Collection "news" -Data $_ }

# ── Support Methods ──────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Support Methods ==="
@(
  @{ title = "Przelew bankowy";     type = "account";       icon = "🏦"; order = 1; active = $true; description = "<p>Nr konta:</p><p><strong>XX XXXX XXXX XXXX XXXX XXXX XXXX</strong></p>"; url = $null;                   button_label = $null }
  @{ title = "Zrzutka online";      type = "crowdfunding";  icon = "❤️"; order = 2; active = $true; description = "<p>Wesprzyj nas przez platforme Zrzutka.pl.</p>";                                 url = "https://zrzutka.pl";    button_label = "Wesprzyj na Zrzutka.pl" }
  @{ title = "Darowizna rzeczowa";  type = "info";          icon = "🎁"; order = 3; active = $true; description = "<p>Potrzebujemy wsparcia rzeczowego: karma, żwirek, zabawki, koce.</p>";          url = $null;                   button_label = $null }
  @{ title = "Wolontariat";         type = "info";          icon = "🤝"; order = 4; active = $true; description = "<p>Szukamy wolontariuszy do opieki, transportu i promocji kotow.</p>";           url = $null;                   button_label = $null }
) | ForEach-Object { Add-IfEmpty -Collection "support_methods" -Data $_ }

# ── Demo Cats ────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Demo Cats ==="
@(
  @{ slug = "luna";     name = "Luna";    status = "available";   gender = "female";  category = "adult";  date_of_birth = "2021-03-15"; description = "Luna to spokojna i lagodna kotka."; story = "Luna trafila do nas po tym, jak jej wlasciciel musial wyjechac." }
  @{ slug = "puszek";   name = "Puszek";  status = "inTreatment"; gender = "male";    category = "adult";  date_of_birth = "2019-08-12"; description = "Puszek wraca do zdrowia po zabiegu.";              story = "Aktualnie pod opieka weterynarza." }
  @{ slug = "oliver";   name = "Oliver";  status = "available";   gender = "male";    category = "adult";  date_of_birth = "2020-06-01"; description = "Oliver to energiczny kocur z duza osobowoscia.";   story = "Znaleziony jako bezdomny." }
  @{ slug = "mruczek";  name = "Mruczek"; status = "available";   gender = "male";    category = "kitten"; date_of_birth = "2025-01-10"; description = "Malutki Mruczek szuka rodziny pelnej milosci.";    story = $null }
  @{ slug = "zuzia";    name = "Zuzia";   status = "available";   gender = "female";  category = "senior"; date_of_birth = "2015-09-20"; description = "Zuzia to doswiadczona kotka, idealna dla ciszy."; story = "Zuzia spedzila 8 lat z jedna rodzina." }
  @{ slug = "tygrys";   name = "Tygrys";  status = "available";   gender = "male";    category = "adult";  date_of_birth = "2022-11-05"; description = "Tygrys ma piekne prazki i duzo energii.";          story = $null }
  @{ slug = "czesia";   name = "Czesia";  status = "available";   gender = "female";  category = "kitten"; date_of_birth = "2025-02-20"; description = "Czesia to mala odkrywczyni, pelna entuzjazmu.";    story = $null }
) | ForEach-Object { Add-IfEmpty -Collection "cats" -Data $_ }

# ── Adoption Questions ───────────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Adoption Questions ==="
@(
  @{ question = "Imie i nazwisko";                                          field_type = "text";        required = $true;  active = $true; order = 1; placeholder = "Jan Kowalski";  options = $null }
  @{ question = "Adres e-mail";                                             field_type = "text";        required = $true;  active = $true; order = 2; placeholder = "jan@example.com"; options = $null }
  @{ question = "Numer telefonu";                                           field_type = "text";        required = $false; active = $true; order = 3; placeholder = "+48 600 000 000"; options = $null }
  @{ question = "Gdzie mieszkasz?";                                         field_type = "radio";       required = $true;  active = $true; order = 4; placeholder = $null; options = @(@{label="Dom z ogrodem";value="house_garden"},@{label="Mieszkanie z balkonem";value="apartment_balcony"},@{label="Mieszkanie bez balkonu";value="apartment"}) }
  @{ question = "Czy masz inne zwierzeta?";                                 field_type = "multiselect"; required = $true;  active = $true; order = 5; placeholder = $null; options = @(@{label="Pies";value="dog"},@{label="Inny kot";value="cat"},@{label="Inne";value="other"},@{label="Brak zwierzat";value="none"}) }
  @{ question = "Czy miałes/as wczesniej kota?";                            field_type = "radio";       required = $true;  active = $true; order = 6; placeholder = $null; options = @(@{label="Tak, mam doswiadczenie";value="yes"},@{label="Nie, to bedzie moj pierwszy kot";value="no"}) }
  @{ question = "Ile godzin dziennie kot bedzie sam w domu?";               field_type = "radio";       required = $true;  active = $true; order = 7; placeholder = $null; options = @(@{label="Do 4 godzin";value="0-4h"},@{label="4-8 godzin";value="4-8h"},@{label="Powyzej 8 godzin";value="8h+"}) }
  @{ question = "Dlaczego chcesz adoptowac tego kota? Napisz cos o sobie."; field_type = "textarea";    required = $true;  active = $true; order = 8; placeholder = "Opowiedz nam o sobie..."; options = $null }
) | ForEach-Object { Add-IfEmpty -Collection "adoption_questions" -Data $_ }

# ── Public file access (older Directus used roles instead of policies) ──────
Write-Host ""
Write-Host "=== Public file access ==="
try {
  $roles = (Invoke-Directus -Ctx $ctx -Method GET -Path "/roles?filter[name][_eq]=Public&fields=id").data
  if ($roles -and $roles.Count -gt 0) {
    $publicRole = $roles[0].id
    foreach ($col in @("directus_files", "cats_files", "cats_traits", "forever_home_photos")) {
      try {
        Invoke-Directus -Ctx $ctx -Method POST -Path "/permissions" `
          -Body @{ role = $publicRole; collection = $col; action = "read"; fields = @("*") } | Out-Null
        OK "$col public read"
      } catch {
        WARN "$col already set or policy-based"
      }
    }
  } else {
    WARN "Public role not found — modern Directus uses policies (handled by setup.ps1)"
  }
} catch {
  WARN "Public role lookup skipped — modern Directus uses policies"
}

Write-Host ""
Write-Host "Seed complete!" -ForegroundColor Green
Write-Host "   Next:"
Write-Host "   1. Go to $DirectusUrl/admin"
Write-Host "   2. Add photos to cats"
Write-Host "   3. Update social media URLs"
Write-Host "   4. Run .\directus\patch-labels.ps1 for Polish field labels"
