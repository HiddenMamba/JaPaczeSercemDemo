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
- [Node.js 18+](https://nodejs.org/) (LTS wystarczy)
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

### 4. Jednym poleceniem: schemat + uprawnienia + ustawienia:
```bash
bash directus/setup.sh
```
Admin dostępny na <http://localhost:8055/admin> (login: `admin@example.com` / `admin123`).

### 5. (Opcjonalnie) Zasiej przykładowe dane:
```bash
bash directus/seed.sh
```

### 6. (Opcjonalnie) Zaimportuj koty z folderu `posortowane_koty/`:
```bash
bash directus/import-cats.sh
```
Każdy podfolder (np. `posortowane_koty/Gotowe do adopcji/Majo/`) staje się
nowym kotem w CMS. Pierwsze zdjęcie w folderze zostaje głównym.
Plik `opis.txt` (opcjonalny) staje się opisem.
Skrypt jest idempotentny — można uruchamiać wielokrotnie, istniejące koty
są pomijane. Zobacz [sekcję migracji](#-migracja-posortowane_koty) niżej.

### 7. Uruchom frontend:
```bash
cp frontend/.env.example frontend/.env.local
cd frontend && npm install && npm run dev
```
Strona na <http://localhost:3000>.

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
│   ├── schema-snapshot.json       # Schemat bazy danych (wersjonowany)
│   ├── setup.sh                   # Pełny setup fresh instance
│   ├── seed.sh                    # Zasiew danymi
│   ├── import-cats.sh             # Import z posortowane_koty/
│   ├── import-cats.mjs            # Skrypt importu (Node 18+)
│   ├── patch-labels.sh            # Polskie etykiety pól
│   ├── patch-cat-status.sh        # Synchronizacja choices statusu
│   ├── patch-page-style.sh        # Uproszczenie page_style
│   ├── patch-forever-home-photos.sh # Kolekcja zdjęć z domu stałego
│   ├── patch-site-settings.sh     # Nowe pola site_settings
│   └── run-render.sh              # Interaktywny runner dla Render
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

Wymaga **Node 18+** (wbudowany `fetch`, `FormData`). Skrypt jest idempotentny:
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
CMS, **nie używaj `setup.sh`**. Dla żywej instancji użyj patchy w tej kolejności
(wybierz numer w `run-render.sh`):

1. `4 → patch-page-style.sh` — aktualizuje `page_style`
2. `3 → patch-cat-status.sh` — synchronizuje choices statusu (usuwa `reserved`, dodaje `virtual`)
3. `5 → patch-forever-home-photos.sh` — kolekcja `forever_home_photos`
4. `6 → patch-site-settings.sh` — nowe pola `site_settings` (np. obrazek 404)
5. `2 → patch-labels.sh` — polskie etykiety

Następnie:
- wdroż nowy frontend (Vercel auto-deploy po pushu),
- opcjonalnie uruchom `8 → import-cats.sh`, by zaimportować koty z `posortowane_koty/`.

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
| `RESEND_API_KEY` | klucz z resend.com (opcjonalny) |
| `CONTACT_EMAIL` | email do odbierania wiadomości |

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

# 2. Jednorazowy setup (fresh)
bash directus/setup.sh

# 3. Dane
bash directus/seed.sh
bash directus/import-cats.sh

# 4. Frontend
cp frontend/.env.example frontend/.env.local
cd frontend && npm install && npm run dev
```

Frontend dostępny na <http://localhost:3000>
Directus admin na <http://localhost:8055/admin>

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

| Skrypt | Opis |
|---|---|
| `bash directus/setup.sh` | Pełny setup fresh instance: schemat + uprawnienia + singletons |
| `bash directus/seed.sh` | Zasiew podstawowych danych (koty demo, strony, pytania) |
| `bash directus/import-cats.sh` | Import kotów z `posortowane_koty/` (idempotentny) |
| `bash directus/run-render.sh` | Interaktywny runner dla seed i patchy |
| `bash directus/patch-labels.sh` | Polskie etykiety i wartości dropdownów |
| `bash directus/patch-cat-status.sh` | Synchronizuje choices `cats.status` (dodaje `virtual`, usuwa `reserved`) |
| `bash directus/patch-page-style.sh` | Upraszcza `page_style` |
| `bash directus/patch-forever-home-photos.sh` | Dodaje kolekcję `forever_home_photos` |
| `bash directus/patch-site-settings.sh` | Nowsze pola `site_settings` |
| `bash directus/patch-menu-items.sh` | Synchronizuje pozycje top-baru (5 wymaganych linków) |
| `powershell -File directus/patch-cat-status.ps1` | To samo (Windows) |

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
