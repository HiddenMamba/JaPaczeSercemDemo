# Deploying to your own VPS

End-to-end guide for standing up the whole stack — Postgres, Redis, Directus,
Next.js, Caddy TLS — on a single Linux VPS.

> Takes ~15 minutes on a fresh server once DNS has propagated.

---

## 1 · What you need before you start

| Thing | Why | Where to get it |
| --- | --- | --- |
| A Linux VPS | Everything runs on one host | Hetzner CX22, DigitalOcean $6 droplet, Scaleway Stardust, OVH VPS — anything with ≥ 2 GB RAM and Ubuntu 22.04 / 24.04 or Debian 12 works |
| A domain name | Caddy needs it for TLS | Any registrar. Create an A record pointing `japaczesercem.pl` and `www.japaczesercem.pl` at the VPS IP, and wait for propagation (`dig +short japaczesercem.pl` must return the IP) |
| SSH access to the VPS | For the initial setup | Your existing public key |
| ~5 minutes of patience | Let's Encrypt handshake + first Directus boot | Coffee |

---

## 2 · Prepare the VPS (one-time, human on the server)

SSH in as a user with `sudo`. Replace commands with your package manager's
equivalent if you're not on Debian/Ubuntu.

```bash
# System update
sudo apt update && sudo apt upgrade -y

# Docker + compose plugin (official convenience script)
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker          # pick up the new group without logging out

# Minimal firewall: SSH + HTTP + HTTPS, deny everything else
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp     # HTTP/3
sudo ufw --force enable

# Unattended security upgrades (optional but recommended)
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure --priority=low unattended-upgrades
```

---

## 3 · Clone the repo and configure

```bash
cd /opt
sudo git clone <your-git-url> japaczesercem
sudo chown -R $USER:$USER japaczesercem
cd japaczesercem

cp .env.prod.example .env
# Edit .env in your favorite editor
nano .env
```

Fill in **every** variable. The ones marked `CHANGE_ME_*` must get real random
values — generate each with:

```bash
openssl rand -base64 48     # for DIRECTUS_SECRET and passwords
```

> Keep a copy of `.env` in a password manager. If you lose
> `DIRECTUS_SECRET` you'll be locked out of every existing session.

---

## 4 · Boot the stack

```bash
docker compose pull
docker compose up -d

# Watch first-boot. Directus takes 30–60 s to migrate the empty DB.
docker compose logs -f directus
# ^C once you see "Server started at http://0.0.0.0:8055"

# Caddy obtains the TLS cert during this window — verify in a second shell:
docker compose logs caddy | grep -i "certificate obtained"
```

Open `https://<your-domain>/cms` — you should see the Directus login. Sign in
with `DIRECTUS_ADMIN_EMAIL` / `DIRECTUS_ADMIN_PASSWORD`.

> **Cert errors in a browser?** DNS hasn't propagated yet. Run
> `dig +short <your-domain>` on the VPS — the result must be the VPS's own
> IP. Wait until it is, then `docker compose restart caddy`.

---

## 5 · Seed the CMS

From your laptop (NOT the VPS), point the existing seed scripts at the live
URL. This is the same workflow we use against Render.

```bash
# On your laptop, in the repo root
cp .env.render.example .env.render
# edit .env.render → set DIRECTUS_URL to https://<your-domain>/cms
#                    DIRECTUS_EMAIL and DIRECTUS_PASSWORD to your admin login
#
# Wrap the password in SINGLE quotes if it contains a " character:
#   export DIRECTUS_PASSWORD='p"ssw"rd'

set -a && source .env.render && set +a

# 1. Create collections + static token + public policy + sample content
bash directus/seed.sh

# 2. Ensure the status enum knows about `virtual`
bash directus/patch-labels.sh

# 3. Ship the 6-item top nav
bash directus/patch-menu-items.sh

# 4. Upload real cats + their photos from posortowane_koty/
bash directus/import-cats.sh
```

All four scripts are idempotent — re-running them is safe and only patches
drift. If you later add a cat to `posortowane_koty/`, re-run step 4 and only
the new one is uploaded.

---

## 6 · Point the frontend at Directus

The frontend is already baked at `docker compose build` time with
`NEXT_PUBLIC_DIRECTUS_URL=https://<domain>/cms` and the server reaches
Directus internally via `http://directus:8055` — no further config needed.

Verify end-to-end:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://<your-domain>/
curl -s -o /dev/null -w "%{http_code}\n" https://<your-domain>/koty
curl -s -o /dev/null -w "%{http_code}\n" https://<your-domain>/cms/server/ping
# Expect: 200, 200, 200
```

---

## 7 · Day-two operations

### Pull in new code

```bash
cd /opt/japaczesercem
git pull
docker compose build frontend     # rebuild the baked Next.js bundle
docker compose up -d              # recreates only what changed
```

Directus and Postgres don't restart unless their image tags change — zero
downtime for CMS data.

### View logs

```bash
docker compose logs -f --tail=200 frontend
docker compose logs -f --tail=200 directus
docker compose logs -f --tail=200 caddy
```

Log rotation is already configured (`json-file`, 10 MB × 3 per container).

### Backups

Two things need to survive: the **Postgres database** and the **uploads
volume**. A nightly cron is enough for a foundation site:

```bash
# /etc/cron.daily/japaczesercem-backup (chmod +x)
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date +%Y%m%d-%H%M%S)
DEST=/var/backups/japaczesercem
mkdir -p "$DEST"

# Database dump
docker compose -f /opt/japaczesercem/docker-compose.yml exec -T postgres \
  pg_dump -U directus -d catadoption | gzip > "$DEST/db-$STAMP.sql.gz"

# Uploads volume (tar the Docker-managed volume)
docker run --rm \
  -v japaczesercem_directus_uploads:/data:ro \
  -v "$DEST":/backup alpine \
  tar czf "/backup/uploads-$STAMP.tar.gz" -C /data .

# Keep 14 days
find "$DEST" -name "*.gz" -mtime +14 -delete
```

For off-host backups, pipe those into `rclone` to any S3-compatible target.

### Restoring

```bash
# Database
gunzip -c /var/backups/japaczesercem/db-20260101-030000.sql.gz \
  | docker compose exec -T postgres psql -U directus -d catadoption

# Uploads
docker run --rm \
  -v japaczesercem_directus_uploads:/data \
  -v /var/backups/japaczesercem:/backup alpine \
  sh -c "cd /data && tar xzf /backup/uploads-20260101-030000.tar.gz"
```

### Rotating the admin password

Change it inside the Directus admin UI (User Settings → Password). The
`DIRECTUS_ADMIN_PASSWORD` env var only seeds a brand-new DB; after that it's
decorative.

### Scaling up

- **More RAM**: bump `deploy.resources.limits.memory` in `docker-compose.yml`
  for `directus` (default 1 GB) and `frontend` (default 512 MB).
- **Separate DB host**: point `DB_HOST` at an external Postgres (RDS,
  Supabase, Hetzner managed) and delete the `postgres` service.
- **Multi-node**: move `caddy_data` + Postgres to shared storage, run
  multiple `frontend` and `directus` replicas behind Caddy's upstream list.
  Directus is already configured to share session/cache state via Redis.

---

## 8 · For the coding agent (`agent-runnable`)

Copy-paste these blocks into a coding agent to reproduce the deployment.
Every block is idempotent; re-running produces no diff on a healthy system.

### 8.1 · Bootstrap the VPS

```bash
# Requires: $DOMAIN, $VPS_SSH (e.g. root@1.2.3.4) in the shell
ssh "$VPS_SSH" 'bash -s' <<'REMOTE'
set -euo pipefail
command -v docker >/dev/null || curl -fsSL https://get.docker.com | sh
ufw allow OpenSSH 80/tcp 443/tcp 443/udp && ufw --force enable
mkdir -p /opt/japaczesercem && chown -R $USER:$USER /opt/japaczesercem
REMOTE
```

### 8.2 · Push code and `.env`

```bash
rsync -az --delete \
  --exclude node_modules --exclude .git --exclude .next \
  --exclude 'frontend/.env.local' --exclude '.env.render' \
  ./ "$VPS_SSH":/opt/japaczesercem/

# `.env` is populated from a password manager, NEVER from a tracked file.
scp /path/to/local/.env.secrets "$VPS_SSH":/opt/japaczesercem/.env
ssh "$VPS_SSH" chmod 600 /opt/japaczesercem/.env
```

### 8.3 · Bring it up

```bash
ssh "$VPS_SSH" 'cd /opt/japaczesercem && docker compose pull && docker compose up -d'

# Wait for Directus healthcheck
for i in $(seq 1 30); do
  code=$(ssh "$VPS_SSH" 'curl -sk -o /dev/null -w %{http_code} https://'"$DOMAIN"'/cms/server/ping' || echo 000)
  [ "$code" = "200" ] && { echo "ready"; break; }
  sleep 5
done
```

### 8.4 · Seed from your laptop

```bash
export DIRECTUS_URL="https://$DOMAIN/cms"
export DIRECTUS_EMAIL=...
export DIRECTUS_PASSWORD=...
bash directus/seed.sh
bash directus/patch-labels.sh
bash directus/patch-menu-items.sh
bash directus/import-cats.sh
```

### 8.5 · Smoke-test

```bash
for r in / /koty /koty-za-teczowym-mostem /koty-w-domach-stalych \
         /aktualnosci /o-nas /wesprzyj-nas /kontakt; do
  code=$(curl -sk -o /dev/null -w "%{http_code}" "https://$DOMAIN$r")
  printf "%-32s %s\n" "$r" "$code"
done
```

Expected: every line ends in `200`.

---

## 9 · Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `caddy: too many certificates already issued` | Hit Let's Encrypt rate limit while debugging | Switch Caddy to the staging CA (comment in `Caddyfile`) until stable, then flip back |
| `directus: ECONNREFUSED postgres:5432` on first boot | Postgres still initializing | `docker compose restart directus` once Postgres logs show `database system is ready` |
| Frontend serves stale data after a cat change | Next.js RSC/data cache | Every route uses `export const dynamic = "force-dynamic"`, so there's no HTTP cache — if you still see staleness, it's Cloudflare/Caddy; purge there |
| `413 Payload Too Large` when uploading a huge cat photo | Default Caddy limit | Add `request_body { max_size 25MB }` inside the site block in `Caddyfile` |
| Photos vanished after redeploy | Volume wiped (don't `docker compose down -v` in prod!) | Restore from the nightly backup — see §7 |
