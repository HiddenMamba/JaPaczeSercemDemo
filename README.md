# 🐱 Ja Pacze Sercem — Strona Adopcyjna

Strona internetowa fundacji adopcyjnej zbudowana na **Next.js 15** + **Directus CMS** + **PostgreSQL**.

- Zarządzanie treścią bez kodu — przez panel admina Directus
- Przeglądarka kotów z filtrami (status, wiek, płeć, cechy)
- Dedykowana galeria „Za tęczowym mostem" dla kotów, które odeszły
- Formularz adopcyjny generujący gotową wiadomość
- Aktualności, partnerzy, sposoby wsparcia
- Automatyczny HTTPS przez Caddy (produkcja) lub Vercel (demo)

---

## 🏁 Najszybszy start (lokalnie, w 5 minut)

Idealne dla zupełnie nowego komputera, bez wcześniejszej konfiguracji.

### 1. Zainstaluj:
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (zawiera `docker compose`)
- [Node.js 20 LTS](https://nodejs.org/)
- Git

### 2. Sklonuj repo:
```bash
git clone https://github.com/HiddenMamba/JaPaczeSercemDemo.git
cd JaPaczeSercemDemo
```

### 3. Uruchom CMS (PostgreSQL + Directus):
```bash
docker compose -f docker-compose.dev.yml up -d postgres directus
# Poczekaj ~15s, aż Directus wystartuje
```

### 4. Jeden skrypt, cały CMS (schemat + uprawnienia + menu + seed + import kotów):

**macOS / Linux (bash):**
```bash
bash directus/bootstrap.sh
```

**Windows (PowerShell):**
```powershell
.\directus\bootstrap.ps1
```

`bootstrap` to wrapper łańcuchowo wywołujący `setup → patch-menu-items → seed → import-cats`. Każdy krok jest idempotentny — można uruchamiać wielokrotnie.

Flagi: `SKIP_IMPORT=1 bash directus/bootstrap.sh` (bash) albo `.\directus\bootstrap.ps1 -SkipImport` (PS) — pomija import z `posortowane_koty/`.

Admin dostępny na <http://localhost:8055/admin> (login: `admin@example.com` / `admin123`).

### 5. Wygeneruj token API dla frontendu:
1. <http://localhost:8055/admin/users> → Twój użytkownik → **Token** → odśwież → skopiuj.
2. `cp frontend/.env.example frontend/.env.local` (lub w Eksploratorze Windows z włączonymi plikami ukrytymi).
3. Wklej token do `DIRECTUS_TOKEN=` w `frontend/.env.local`.

### 6. Uruchom frontend:
```bash
cd frontend && npm install && npm run dev
```
Strona na <http://localhost:3000>.

> **Podnoszenie już istniejącej instalacji po `git pull`?** Zamiast bootstrapa uruchom:
> `bash directus/migrate.sh` (bash) albo `.\directus\migrate.ps1` (PS) — aplikuje wszystkie patche po kolei.

---

## 🗂️ Struktura projektu

```
JaPaczeSercemDemo/
├── frontend/              # Next.js 15 (App Router)
│   ├── app/               # Strony (koty, aktualnosci, kontakt, ...)
│   │   ├── koty/                    # Browser adopcji + /koty/[slug]
│   │   ├── koty-w-domach-stalych/   # Galeria kotów po adopcji
│   │   └── koty-za-teczowym-mostem/ # Galeria kotów „in memoriam"
│   ├── components/        # Komponenty UI
│   ├── lib/               # directus.ts, types.ts, cat-status.ts, ...
│   └── .env.example       # Przykład zmiennych środowiskowych
├── directus/
│   ├── schema-snapshot.json           # Schemat bazy danych (wersjonowany)
│   ├── Directus.Common.psm1           # DRY: shared helpers dla PowerShell
│   ├── bootstrap.{sh,ps1}             # Fresh install (setup + seed + patche)
│   ├── migrate.{sh,ps1}               # Upgrade istniejącej instancji
│   ├── setup.{sh,ps1}                 # Schemat + uprawnienia + singletons
│   ├── seed.{sh,ps1}                  # Demo content
│   ├── import-cats.{sh,ps1,mjs}       # Import z posortowane_koty/ (Node 20+)
│   ├── patch-labels.{sh,ps1}          # Polskie etykiety
│   ├── patch-cat-status.{sh,ps1}      # Choices cats.status
│   ├── patch-page-style.{sh,ps1}      # Motyw kolorystyczny (page_style.theme)
│   ├── patch-forever-home-photos.{sh,ps1} # Kolekcja forever_home_photos
│   ├── patch-site-settings.{sh,ps1}   # Nowe pola site_settings
│   ├── patch-menu-items.{sh,ps1}      # Top-bar (reconcile)
│   └── run-render.sh                  # Interaktywny runner dla Render (bash)
├── scripts/
│   ├── backup.sh                      # pg_dump + tar uploads → backups/
│   └── restore.sh                     # Odtworzenie z backupu
├── posortowane_koty/          # Źródłowe dane do migracji (zdjęcia + opisy)
├── docker-compose.yml         # Produkcja (VPS)
├── docker-compose.dev.yml     # Development lokalny
├── Caddyfile                  # Reverse proxy + HTTPS
└── .env.prod.example          # Przykład zmiennych produkcyjnych
```

---

## 🐾 Migracja `posortowane_koty/`

Repo zawiera folder `posortowane_koty/` z kotami pogrupowanymi po statusie.
Skrypt `directus/import-cats.sh` automatycznie przenosi je do Directusa.

### Oczekiwana struktura katalogów
```
posortowane_koty/
├── Gotowe do adopcji/     → status = available
│   └── Majo/
│       ├── opis.txt       (opcjonalny opis)
│       └── *.jpg          (jedno lub więcej zdjęć)
├── Wkrotce do adopcji/    → status = inTreatment
├── Adopcja wirtualna/     → status = virtual
├── W swoich domach/       → status = adopted
├── Na zawsze w sercach/   → status = rainbow
└── _Nieprzypisane/        (pomijany, prefix „_")
```

### Użycie

```bash
# Lokalnie (docker-compose.dev.yml):
bash directus/import-cats.sh

# Przeciwko Render (produkcja):
DIRECTUS_URL=https://ja-pacze-sercem-cms.onrender.com \
DIRECTUS_EMAIL=admin@... \
DIRECTUS_PASSWORD=yourpass \
bash directus/import-cats.sh
```

### Flagi (zmienne środowiskowe)

| Zmienna      | Opis |
|---|---|
| `DRY_RUN=1`   | pokaż co by zrobił, nic nie zapisuj |
| `OVERWRITE=1` | aktualizuj istniejące koty (domyślnie pomijane) |
| `DEBUG=1`     | drukuj stack trace przy błędzie |
| `SOURCE_DIR`  | nadpisz lokalizację folderu z kotami |

Wymaga **Node 20 LTS** (wbudowany `fetch`, `FormData`). Skrypt jest idempotentny:
koty, których `slug` już istnieje, są pomijane bez błędu.

---

## 🚀 CZĘŚĆ 1 — Setup online (demo, BEZPŁATNE)

### Wymagania
- Konto GitHub
- Konto Render (render.com)
- Konto Vercel (vercel.com)

---

### Krok 1 — Render: PostgreSQL

1. Render → **New → PostgreSQL**
2. Nazwa: `cat-adoption-db`, Plan: **Free**
3. Skopiuj **Internal Database URL** — potrzebny w kroku 2

---

### Krok 2 — Render: Directus CMS

1. Render → **New → Web Service**
2. Docker image: `directus/directus:11`
3. Plan: **Free**
4. Zmienne środowiskowe:

| Zmienna | Wartość |
|---|---|
| `DB_CLIENT` | `pg` |
| `DB_HOST` | hostname z Internal Database URL |
| `DB_PORT` | `5432` |
| `DB_DATABASE` | nazwa bazy |
| `DB_USER` | użytkownik bazy |
| `DB_PASSWORD` | hasło bazy |
| `SECRET` | dowolny długi losowy ciąg |
| `ADMIN_EMAIL` | twój email admina |
| `ADMIN_PASSWORD` | silne hasło |
| `PUBLIC_URL` | `https://twoj-render-url.onrender.com` |
| `STORAGE_LOCATIONS` | `local` |
| `STORAGE_LOCAL_ROOT` | `/directus/uploads` |
| `CORS_ENABLED` | `true` |
| `CORS_ORIGIN` | `https://twoja-domena.vercel.app` |

---

### Krok 3 — Setup CMS jednym poleceniem

Po uruchomieniu Directus:

```bash
DIRECTUS_URL=https://twoj-cms.onrender.com \
DIRECTUS_EMAIL=admin@email.com \
DIRECTUS_PASSWORD=haslo \
bash directus/setup.sh
```

To zaaplikuje schemat, ustawi publiczne uprawnienia, doda singleton `site_settings`.

### Krok 4 — Seedowanie / import

```bash
# Interaktywnie:
bash directus/run-render.sh
# Wybierz: 1 (seed), 8 (import z posortowane_koty/), itp.
```

Seed tworzy:
- 🐱 przykładowe koty, 📰 3 artykuły, 📄 3 strony
- 🧭 7 pozycji menu, ❤️ 4 sposoby wsparcia
- 🤝 social linki, ❓ 8 pytań formularza

---

### Krok 5 — Polskie etykiety pól (opcjonalnie)

```bash
bash directus/run-render.sh   # wybierz 2
```

---

### Aktualizacja istniejącej instancji Directus

Jeśli frontend jest już wdrożony, a chcesz tylko dodać nowe zmiany w istniejącym
CMS, **nie używaj `setup.sh`** ani `bootstrap`. Odpal zamiast tego:

```bash
DIRECTUS_URL=https://ja-pacze-sercem-cms.onrender.com \
DIRECTUS_EMAIL=admin@... \
DIRECTUS_PASSWORD=yourpass \
  bash directus/migrate.sh
```

albo w PowerShell:

```powershell
.\directus\migrate.ps1 -DirectusUrl "https://ja-pacze-sercem-cms.onrender.com" -Email "admin@..." -Password "yourpass"
```

`migrate` uruchamia wszystkie patche po kolei (page-style → cat-status → forever-home-photos → site-settings → menu-items → labels), w kolejności zgodnej z zależnościami między nimi. Wszystkie są idempotentne.

Po migracji **restart kontenera Directus** (schema cache):
- Render: Dashboard → Manual Deploy → Restart service
- Lokalnie: `docker compose -f docker-compose.dev.yml restart directus`

Następnie:
- wdroż nowy frontend (Vercel auto-deploy po pushu),
- opcjonalnie uruchom `bash directus/import-cats.sh`, by zaimportować koty z `posortowane_koty/`.

Uwaga o danych:
- `seed.sh` **nie jest dobrym narzędziem do aktualizacji działającej, wypełnionej instancji** — część kolekcji może dostać duplikaty.
- `import-cats.sh` jest bezpieczny (idempotentny), ale po pierwszym uruchomieniu nowe fotki ręcznie dodawaj w panelu admina.

---

### Krok 6 — Uprawnienia publiczne w Directus

`setup.sh` ustawia je automatycznie. Jeśli ręcznie: **Settings → Access Policies → Public**,
`Read = All` dla wszystkich kolekcji aplikacyjnych.

---

### Krok 7 — Vercel (frontend)

1. Vercel → **Add New → Project** → importuj repo z GitHub
2. Framework: **Next.js**
3. Root Directory: `frontend`
4. Zmienne środowiskowe:

| Zmienna | Wartość |
|---|---|
| `DIRECTUS_URL` | `https://twoj-cms.onrender.com` |
| `DIRECTUS_TOKEN` | statyczny token z Directus → Users → Admin → Token |
| `DIRECTUS_HOST` | `twoj-cms.onrender.com` |
| `NEXT_PUBLIC_DIRECTUS_URL` | `https://twoj-cms.onrender.com` |
| `NEXT_PUBLIC_SITE_URL` | `https://twoja-domena.vercel.app` |
| `NEXT_PUBLIC_SITE_NAME` | `Ja Pacze Sercem` |

5. **Deploy** — strona dostępna pod adresem Vercel.

---

### Krok 8 — UptimeRobot (zapobieganie uśpieniu Render)

Render usypia bezpłatne usługi po 15 min braku ruchu.

1. uptimerobot.com → **Add New Monitor**
2. Type: **HTTP(s)**
3. URL: `https://twoj-cms.onrender.com/server/health`
4. Interval: **5 minut**

---

## 🖥️ CZĘŚĆ 2 — Serwer produkcyjny (VPS)

### Wymagania
- Serwer Ubuntu 22.04+ z min. 2GB RAM
- Domena z dostępem do DNS

### Krok 1 — Przygotowanie serwera
```bash
apt update && apt upgrade -y
apt install -y docker.io docker-compose-plugin git
```

### Krok 2 — Konfiguracja
```bash
git clone https://github.com/HiddenMamba/JaPaczeSercemDemo.git
cd JaPaczeSercemDemo
cp .env.prod.example .env
nano .env  # Wypełnij wszystkie zmienne
```

### Krok 3 — DNS
Ustaw rekord A dla domeny na IP serwera. Caddy automatycznie pobierze certyfikat SSL.

### Krok 4 — Uruchomienie
```bash
docker compose up -d
```

### Krok 5 — Setup + seed
```bash
# Poczekaj ~60s na Directus, potem:
DIRECTUS_URL=http://localhost:8055 \
DIRECTUS_EMAIL=admin@email.com \
DIRECTUS_PASSWORD=haslo \
bash directus/setup.sh

bash directus/seed.sh
bash directus/import-cats.sh   # opcjonalnie
```

---

## 🛠️ Lokalny development — szybki cheatsheet

```bash
# 1. Uruchom bazę + CMS
docker compose -f docker-compose.dev.yml up -d postgres directus

# 2. Jedno polecenie (fresh install): setup + menu + seed + import kotów
bash directus/bootstrap.sh          # macOS / Linux
# .\directus\bootstrap.ps1           # Windows

# 3. Frontend (token API wygenerowany w admin UI)
cp frontend/.env.example frontend/.env.local   # ustaw DIRECTUS_TOKEN
cd frontend && npm install && npm run dev
```

Frontend dostępny na <http://localhost:3000>
Directus admin na <http://localhost:8055/admin>

### Typowe scenariusze

| Co chcę zrobić | Polecenie |
|---|---|
| Fresh clone → działająca strona | `directus/bootstrap.sh` / `.ps1` |
| Pobrałem nowy kod, chcę zaktualizować CMS | `directus/migrate.sh` / `.ps1` |
| Backup bazy + uploadów (lokalny plik) | `scripts/backup.sh` |
| Przywrócenie z backupu | `scripts/restore.sh <timestamp>` albo `latest` |
| Seedowanie demo contentu bez bootstrap | `directus/seed.sh` / `.ps1` |
| Import kotów z `posortowane_koty/` | `directus/import-cats.sh` / `.ps1` |

### 💾 Backup i migracja danych

Nocne backupy uruchamiane przez cron (macOS/Linux):

```bash
# Dodaj do crontab (crontab -e) — codziennie o 3:00
0 3 * * * cd /path/to/JaPaczeSercemDemo && bash scripts/backup.sh >> backups/backup.log 2>&1
```

Każde uruchomienie tworzy parę plików `db-<timestamp>.sql.gz` i `uploads-<timestamp>.tar.gz` w folderze `backups/` (git-ignored). Retencja domyślnie 30 dni; `RETAIN_DAYS=0` wyłącza automatyczne czyszczenie.

**Migracja local → prod** (np. żeby w Render pojawiły się zmiany sprawdzone lokalnie):

```bash
# 1. Zrób backup lokalny
bash scripts/backup.sh

# 2. Przerzuć pliki na VPS / Render Disk / wherever
scp backups/db-20261221-030000.sql.gz          user@host:/tmp/
scp backups/uploads-20261221-030000.tar.gz     user@host:/tmp/

# 3. Na docelowej maszynie, w repo:
BACKUP_DIR=/tmp bash scripts/restore.sh 20261221-030000
```

---

## 📱 Zarządzanie treścią (panel admina)

### Dodawanie kota
1. **Koty → + Utwórz**
2. Wypełnij: Imię, URL (slug), Status, Płeć, Data urodzenia
3. Dodaj zdjęcia (pierwsze = główne)
4. Wybierz cechy szczególne
5. Zapisz

> Kategoria wiekowa (Kocię/Dorosły/Senior) jest obliczana automatycznie z daty urodzenia.

### Statusy kota

| Wartość Directus | Etykieta PL | Gdzie pokazuje się na stronie |
|---|---|---|
| `available`   | Dostępny             | `/koty` (domyślnie widoczny) |
| `inTreatment` | W trakcie leczenia   | `/koty` (domyślnie widoczny) |
| `virtual`     | Adopcja wirtualna    | `/koty` (domyślnie widoczny) |
| `adopted`     | Adoptowany           | `/koty` (ukryty, trzeba odfiltrować), `/koty-w-domach-stalych` |
| `rainbow`     | Za tęczowym mostem   | `/koty-za-teczowym-mostem` (osobna galeria) |

### Zarządzanie banerem
1. **Ustawienia strony** → `banner_enabled = true`
2. Wpisz `banner_text` — pojawi się na górze strony

### Kontakt
1. **Ustawienia strony** → **Telefon kontaktowy** i **E-mail kontaktowy** → wpisz numer i adres
2. **Pokaz telefon publicznie** / **Pokaz e-mail publicznie** = włączone → widać je na `/kontakt`. Puste pole też jest ukryte
3. E-mail trafia dodatkowo jako odbiorca do formularza adopcyjnego

Strona sama nie wysyła maili — otwiera program pocztowy odwiedzającego.

### Zmiana kolorystyki strony
1. **Styl strony** → **Motyw kolorystyczny** → wybierz jeden z 13 motywów → zapisz
2. Baner tekstowy, przyciski, linki, tła i stopka zmieniają się razem z motywem
3. Puste pole = motyw domyślny (`DEFAULT_THEME_ID` w `frontend/lib/themes.ts`)

Nowy motyw: dodaj wpis w `frontend/lib/themes.ts` i ten sam identyfikator w polu `page_style.theme` w `directus/schema-snapshot.json`, potem uruchom `patch-page-style`.

> Kolejność wdrożenia: najpierw nowy frontend, potem `patch-page-style` i `patch-site-settings`. Stary frontend pyta o usunięte pola i dostałby błąd 403.

### Formularz adopcyjny
1. **Pytania adopcyjne** → dodaj/edytuj/ukryj pytania
2. Typy: Tekst, Długi tekst, Jednokrotny wybór (radio), Wielokrotny wybór
3. Dla radio/multiselect dodaj opcje w JSON: `[{"label":"Opcja","value":"wartosc"}]`

### Wesprzyj nas
1. **Sposoby wsparcia → + Utwórz**
2. Typy: Informacja, Numer konta, Link zewnętrzny, Zrzutka/Patronite
3. Opis (rich text), opcjonalny przycisk z linkiem

### Partnerzy
1. **Partnerzy → + Utwórz**
2. Logo, nazwa, opis, link, kolejność

---

## 🔧 Skrypty pomocnicze

Każdy skrypt ma bliźniaka w PowerShell (`.ps1`) o identycznym zachowaniu — jeden wspólny moduł `Directus.Common.psm1` zapewnia DRY (auth, add/update field, batch permissions, UTF-8 encoding fix dla Windows PowerShell 5.1).

### Skrypty zbiorcze (uruchom jeden z nich)

| Bash | PowerShell | Co robi |
|---|---|---|
| `bash directus/bootstrap.sh` | `.\directus\bootstrap.ps1` | **Fresh install**: setup + menu + seed + import kotów. Każdy krok idempotentny. |
| `bash directus/migrate.sh` | `.\directus\migrate.ps1` | **Upgrade istniejącej instancji**: wszystkie patche po kolei, w poprawnej kolejności. |

### Skrypty podstawowe

| Bash | PowerShell | Opis |
|---|---|---|
| `setup.sh` | `setup.ps1` | Schemat + uprawnienia publiczne + singletony. Fresh instance tylko. |
| `seed.sh` | `seed.ps1` | Demo content (koty, news, support methods, pytania adopcyjne). |
| `import-cats.sh` | `import-cats.ps1` | Import z `posortowane_koty/` (idempotentny, wrapper na Node). |
| `run-render.sh` | — | Interaktywny runner do odpalania patchy przeciwko Render. |

### Patche (do działającej instancji)

| Bash | PowerShell | Opis |
|---|---|---|
| `patch-menu-items.sh` | `patch-menu-items.ps1` | Reconcile top-bara (6 linków, poprawna kolejność). |
| `patch-page-style.sh` | `patch-page-style.ps1` | Kolekcja `page_style` + pole `theme` (motyw kolorystyczny). Usuwa stare pola kolorów wraz z wartościami. |
| `patch-cat-status.sh` | `patch-cat-status.ps1` | Synchronizuje choices `cats.status` (usuwa `reserved`). |
| `patch-forever-home-photos.sh` | `patch-forever-home-photos.ps1` | Kolekcja `forever_home_photos` + relacje. |
| `patch-site-settings.sh` | `patch-site-settings.ps1` | Nowsze pola `site_settings` (np. obrazek 404). |
| `patch-labels.sh` | `patch-labels.ps1` | Polskie etykiety pól i kolekcji. |

### Backup / restore

| Skrypt | Opis |
|---|---|
| `bash scripts/backup.sh` | `pg_dump` + tar uploadów → `backups/db-*.sql.gz` + `backups/uploads-*.tar.gz` |
| `bash scripts/restore.sh <timestamp>` | Przywraca parę plików z backupu (pyta o potwierdzenie, `FORCE=1` wyłącza). |
| `bash scripts/restore.sh latest` | Przywraca najnowszy backup. |

---

## 💰 Koszty (wersja demo)

| Usługa | Plan | Koszt |
|---|---|---|
| Render (Directus) | Free | 0 zł |
| Render (PostgreSQL) | Free | 0 zł |
| Vercel (Next.js) | Hobby | 0 zł |
| UptimeRobot | Free | 0 zł |
| **Razem** | | **0 zł/mies.** |

---

## 🔒 Checklista przed wdrożeniem

- [ ] Zmień domyślne hasło admina Directus
- [ ] Ustaw silny `SECRET` w zmiennych Render
- [ ] Skonfiguruj uprawnienia publiczne w Directus (`setup.sh` to robi)
- [ ] Dodaj `DIRECTUS_TOKEN` do zmiennych Vercel
- [ ] Skonfiguruj UptimeRobot dla Render
- [ ] Zaktualizuj `CORS_ORIGIN` na rzeczywistą domenę frontend
