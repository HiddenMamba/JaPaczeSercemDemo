# ── Patch Polish field labels on existing Directus ──────────────────────────
# Mirror of patch-labels.sh. All pf/pc calls refactored into data tables so
# the list of translations is the whole script — easy to diff and extend.
#
# Usage:
#   .\directus\patch-labels.ps1

param(
  [string]$DirectusUrl = $(if ($env:DIRECTUS_URL)      { $env:DIRECTUS_URL }      else { "http://localhost:8055" }),
  [string]$Email       = $(if ($env:DIRECTUS_EMAIL)    { $env:DIRECTUS_EMAIL }    else { "admin@example.com"   }),
  [string]$Password    = $(if ($env:DIRECTUS_PASSWORD) { $env:DIRECTUS_PASSWORD } else { "admin123"             })
)

$ErrorActionPreference = "Stop"
Import-Module -Force "$PSScriptRoot/Directus.Common.psm1"

$ctx = Connect-Directus -DirectusUrl $DirectusUrl -Email $Email -Password $Password

# Set admin user language to Polish so labels render in the panel.
$me = (Invoke-Directus -Ctx $ctx -Method GET -Path "/users/me").data
if ($me -and $me.id) {
  Invoke-Directus -Ctx $ctx -Method PATCH -Path "/users/$($me.id)" -Body @{ language = "pl-PL" } | Out-Null
  OK "Admin language set to Polish"
}

# ── Field label patch helper ─────────────────────────────────────────────────
function Patch-FieldLabel {
  param([string]$Collection, [string]$Field, [string]$Label)
  try {
    Invoke-Directus -Ctx $ctx -Method PATCH -Path "/fields/$Collection/$Field" -Body @{
      meta = @{ translations = @(@{ language = "pl-PL"; translation = $Label }) }
    } | Out-Null
    Write-Host "   OK $Collection.$Field -> $Label"
  } catch {
    Write-Host "   -- $Collection.$Field ($($_.Exception.Message))"
  }
}

function Patch-FieldChoices {
  param([string]$Collection, [string]$Field, [array]$Choices)
  try {
    Invoke-Directus -Ctx $ctx -Method PATCH -Path "/fields/$Collection/$Field" -Body @{
      meta = @{ display = "labels"; options = @{ choices = $Choices } }
    } | Out-Null
    Write-Host "   OK $Collection.$Field choices"
  } catch {
    Write-Host "   -- $Collection.$Field choices"
  }
}

function Patch-CollectionName {
  param([string]$Collection, [string]$Singular, [string]$Plural)
  try {
    Invoke-Directus -Ctx $ctx -Method PATCH -Path "/collections/$Collection" -Body @{
      meta = @{
        translations = @(@{
          language    = "pl-PL"
          translation = $Plural
          singular    = $Singular
          plural      = $Plural
        })
      }
    } | Out-Null
    Write-Host "   OK $Collection -> $Singular / $Plural"
  } catch {
    Write-Host "   -- $Collection"
  }
}

# ── Field labels (same list as patch-labels.sh) ──────────────────────────────
$fieldLabels = @{
  "cats"                 = @(
    @{ f = "name";           l = "Imie" }
    @{ f = "slug";           l = "URL (slug)" }
    @{ f = "status";         l = "Status" }
    @{ f = "category";       l = "Kategoria wiekowa" }
    @{ f = "gender";         l = "Plec" }
    @{ f = "date_of_birth";  l = "Data urodzenia" }
    @{ f = "description";    l = "Opis" }
    @{ f = "story";          l = "Historia" }
    @{ f = "photos";         l = "Zdjecia" }
    @{ f = "traits";         l = "Cechy szczegolne" }
  )
  "cat_traits"           = @(
    @{ f = "label";          l = "Nazwa cechy" }
    @{ f = "icon";           l = "Ikona (emoji)" }
  )
  "news"                 = @(
    @{ f = "title";          l = "Tytul" }
    @{ f = "slug";           l = "URL (slug)" }
    @{ f = "published_at";   l = "Data publikacji" }
    @{ f = "body";           l = "Tresc" }
    @{ f = "excerpt";        l = "Zajawka" }
    @{ f = "cover_image";    l = "Zdjecie glowne" }
  )
  "pages"                = @(
    @{ f = "slug";           l = "Identyfikator strony" }
    @{ f = "title";          l = "Tytul" }
    @{ f = "content";        l = "Tresc" }
  )
  "documents"            = @(
    @{ f = "name";           l = "Nazwa dokumentu" }
    @{ f = "file";           l = "Plik" }
    @{ f = "category";       l = "Kategoria" }
  )
  "menu_items"           = @(
    @{ f = "label";          l = "Etykieta" }
    @{ f = "url";            l = "Adres URL" }
    @{ f = "order";          l = "Kolejnosc" }
    @{ f = "open_in_new_tab"; l = "Otworz w nowej karcie" }
  )
  "social_links"         = @(
    @{ f = "platform";       l = "Platforma" }
    @{ f = "url";            l = "Adres URL" }
    @{ f = "icon";           l = "Ikona" }
  )
  "site_settings"        = @(
    @{ f = "site_name";                   l = "Nazwa strony" }
    @{ f = "tagline";                     l = "Slogan" }
    @{ f = "banner_enabled";              l = "Banner wlaczony" }
    @{ f = "banner_text";                 l = "Tekst bannera" }
    @{ f = "banner_color";                l = "Kolor bannera" }
    @{ f = "not_found_image";             l = "Obrazek strony 404" }
    @{ f = "founded_year";                l = "Rok zalozenia" }
    @{ f = "cats_adopted_before_website"; l = "Koty adoptowane przed strona" }
    @{ f = "contact_form_enabled";        l = "Formularz kontaktowy wlaczony" }
    @{ f = "contact_email";               l = "E-mail kontaktowy" }
    @{ f = "contact_email_visible";       l = "Pokaz e-mail publicznie" }
  )
  "adoption_questions"   = @(
    @{ f = "question";       l = "Pytanie" }
    @{ f = "field_type";     l = "Typ pola" }
    @{ f = "options";        l = "Opcje (JSON)" }
    @{ f = "required";       l = "Wymagane" }
    @{ f = "active";         l = "Aktywne" }
    @{ f = "order";          l = "Kolejnosc" }
    @{ f = "placeholder";    l = "Placeholder" }
  )
  "partners"             = @(
    @{ f = "name";           l = "Nazwa" }
    @{ f = "url";            l = "Strona WWW" }
    @{ f = "logo";           l = "Logo" }
    @{ f = "description";    l = "Opis" }
    @{ f = "order";          l = "Kolejnosc" }
    @{ f = "active";         l = "Aktywny" }
  )
  "support_methods"      = @(
    @{ f = "title";          l = "Tytul" }
    @{ f = "type";           l = "Typ" }
    @{ f = "description";    l = "Opis" }
    @{ f = "url";            l = "Link" }
    @{ f = "button_label";   l = "Tekst przycisku" }
    @{ f = "icon";           l = "Ikona (emoji)" }
    @{ f = "order";          l = "Kolejnosc" }
    @{ f = "active";         l = "Aktywny" }
  )
  "forever_home_photos"  = @(
    @{ f = "cat";            l = "Kot" }
    @{ f = "photo";          l = "Zdjecie" }
    @{ f = "caption";        l = "Podpis" }
    @{ f = "published_at";   l = "Data publikacji" }
  )
  "page_style"           = @(
    @{ f = "primary_color";           l = "Kolor glowny" }
    @{ f = "secondary_color";         l = "Kolor pomocniczy" }
    @{ f = "accent_color";            l = "Kolor akcentu" }
    @{ f = "background_color";        l = "Kolor tla" }
    @{ f = "text_color";              l = "Kolor tekstu" }
    @{ f = "nav_background_color";    l = "Kolor tla nawigacji" }
    @{ f = "footer_background_color"; l = "Kolor tla stopki" }
    @{ f = "surface_color";           l = "Kolor powierzchni (karty, formularze)" }
    @{ f = "surface_alt_color";       l = "Alternatywny kolor powierzchni" }
    @{ f = "base_font_size";          l = "Bazowy rozmiar tekstu (px)" }
  )
}

foreach ($collection in $fieldLabels.Keys) {
  Write-Host ""
  Write-Host "=== $collection ==="
  foreach ($entry in $fieldLabels[$collection]) {
    Patch-FieldLabel -Collection $collection -Field $entry.f -Label $entry.l
  }
}

# ── Choice labels for cats.status / category / gender ────────────────────────
Write-Host ""
Write-Host "=== cats choices ==="
Patch-FieldChoices -Collection "cats" -Field "status" -Choices @(
  @{ text = "Dostępny";             value = "available"   }
  @{ text = "W trakcie leczenia";   value = "inTreatment" }
  @{ text = "Adopcja wirtualna";    value = "virtual"     }
  @{ text = "Adoptowany";           value = "adopted"     }
  @{ text = "Za tęczowym mostem";   value = "rainbow"     }
)
Patch-FieldChoices -Collection "cats" -Field "category" -Choices @(
  @{ text = "Kocię";    value = "kitten" }
  @{ text = "Dorosły";  value = "adult"  }
  @{ text = "Senior";   value = "senior" }
)
Patch-FieldChoices -Collection "cats" -Field "gender" -Choices @(
  @{ text = "Samiec";   value = "male"    }
  @{ text = "Samica";   value = "female"  }
  @{ text = "Nieznana"; value = "unknown" }
)

# ── Collection display names ─────────────────────────────────────────────────
Write-Host ""
Write-Host "=== Collection translations ==="

$collectionNames = @(
  @("cats",                "Kot",                "Koty")
  @("cat_traits",          "Cecha kota",         "Cechy kotow")
  @("news",                "Aktualnosc",         "Aktualnosci")
  @("pages",               "Strona",             "Strony")
  @("documents",           "Dokument",           "Dokumenty")
  @("menu_items",          "Element menu",       "Menu")
  @("social_links",        "Link social media",  "Social media")
  @("site_settings",       "Ustawienia",         "Ustawienia strony")
  @("adoption_questions",  "Pytanie",            "Pytania adopcyjne")
  @("partners",            "Partner",            "Partnerzy")
  @("support_methods",     "Sposob wsparcia",    "Sposoby wsparcia")
  @("forever_home_photos", "Zdjecie z domu stalego", "Zdjecia z domu stalego")
  @("page_style",          "Styl strony",        "Styl strony")
)
foreach ($c in $collectionNames) {
  Patch-CollectionName -Collection $c[0] -Singular $c[1] -Plural $c[2]
}

Write-Host ""
Write-Host "Done!" -ForegroundColor Green
