#!/usr/bin/env node
/**
 * import-cats.mjs — bulk-import cats from `posortowane_koty/` into Directus.
 *
 * Folder layout expected at the repo root:
 *
 *   posortowane_koty/
 *     <Status label in Polish>/
 *       <Cat name>/
 *         opis.txt            (optional description)
 *         *.jpg | *.png | ... (one or more photos)
 *
 * The first image becomes the main photo. Cats whose slug already exists in
 * Directus are skipped by default (safe to re-run). Folders starting with
 * "_" (e.g. `_Nieprzypisane`) are ignored.
 *
 * Environment variables (all have sensible local-dev defaults):
 *
 *   DIRECTUS_URL          default http://localhost:8055
 *   DIRECTUS_EMAIL        default admin@example.com
 *   DIRECTUS_PASSWORD     default admin123
 *   SOURCE_DIR            default <repo>/posortowane_koty
 *   OVERWRITE=1           update existing cats (default: skip)
 *   DRY_RUN=1             print what would happen, change nothing
 *
 * Requires Node 18+ (built-in fetch, FormData, Blob).
 */

import { readFile, readdir, stat } from "node:fs/promises";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// ── Config ────────────────────────────────────────────────────────────────────

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");

const DIRECTUS_URL = (process.env.DIRECTUS_URL ?? "http://localhost:8055").replace(/\/$/, "");
const DIRECTUS_EMAIL = process.env.DIRECTUS_EMAIL ?? "admin@example.com";
const DIRECTUS_PASSWORD = process.env.DIRECTUS_PASSWORD ?? "admin123";
const SOURCE_DIR = process.env.SOURCE_DIR ?? join(REPO_ROOT, "posortowane_koty");
const OVERWRITE = process.env.OVERWRITE === "1";
const DRY_RUN = process.env.DRY_RUN === "1";

/** Maps `posortowane_koty/<folder>` → Directus `cats.status` value. */
const STATUS_MAP = {
  "Gotowe do adopcji":  "available",
  "Wkrotce do adopcji": "inTreatment",
  "Adopcja wirtualna":  "virtual",
  "W swoich domach":    "adopted",
  "Na zawsze w sercach":"rainbow",
};

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);

// ── Tiny logger ───────────────────────────────────────────────────────────────

const log = {
  info:  (m) => console.log(m),
  ok:    (m) => console.log(`  \u001B[32m✓\u001B[0m ${m}`),
  warn:  (m) => console.log(`  \u001B[33m~\u001B[0m ${m}`),
  fail:  (m) => console.log(`  \u001B[31m✗\u001B[0m ${m}`),
  step:  (m) => console.log(`\n\u001B[1m=== ${m} ===\u001B[0m`),
};

// ── Directus HTTP client (tiny wrapper around fetch) ──────────────────────────

/**
 * @param {string} token
 * @returns {{
 *   get: (path: string) => Promise<any>,
 *   post: (path: string, body: any) => Promise<any>,
 *   patch: (path: string, body: any) => Promise<any>,
 *   upload: (filename: string, mime: string, bytes: Buffer) => Promise<any>,
 * }}
 */
function createClient(token) {
  const headers = { Authorization: `Bearer ${token}` };

  async function request(path, init = {}) {
    const res = await fetch(`${DIRECTUS_URL}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
    const text = await res.text();
    const payload = text ? safeJson(text) : null;
    if (!res.ok) {
      const msg = payload?.errors?.[0]?.message ?? `HTTP ${res.status}`;
      throw new Error(`${init.method ?? "GET"} ${path} → ${msg}`);
    }
    return payload;
  }

  return {
    get:   (path) => request(path),
    post:  (path, body) => request(path, { method: "POST",  body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    patch: (path, body) => request(path, { method: "PATCH", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    async upload(filename, mime, bytes) {
      const form = new FormData();
      form.append("file", new Blob([bytes], { type: mime }), filename);
      const res = await fetch(`${DIRECTUS_URL}/files`, { method: "POST", headers, body: form });
      const text = await res.text();
      const payload = safeJson(text);
      if (!res.ok) {
        const msg = payload?.errors?.[0]?.message ?? `HTTP ${res.status}`;
        throw new Error(`upload ${filename} → ${msg}`);
      }
      return payload?.data;
    },
  };
}

function safeJson(text) {
  try { return JSON.parse(text); } catch { return null; }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Converts a Polish cat name to a URL-safe slug. */
function slugify(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")        // strip combining diacritics
    .replace(/ł/gi, "l").replace(/ą/gi, "a")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mimeFromExt(ext) {
  switch (ext.toLowerCase()) {
    case ".jpg":
    case ".jpeg": return "image/jpeg";
    case ".png":  return "image/png";
    case ".webp": return "image/webp";
    case ".gif":  return "image/gif";
    case ".avif": return "image/avif";
    default:      return "application/octet-stream";
  }
}

async function listDirs(path) {
  const entries = await readdir(path, { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).map((e) => e.name);
}

async function listFiles(path) {
  const entries = await readdir(path, { withFileTypes: true });
  return entries.filter((e) => e.isFile()).map((e) => e.name);
}

// ── Authenticate ──────────────────────────────────────────────────────────────

async function login() {
  const res = await fetch(`${DIRECTUS_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: DIRECTUS_EMAIL, password: DIRECTUS_PASSWORD }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.data?.access_token) {
    throw new Error(`Login failed (${res.status}) at ${DIRECTUS_URL}`);
  }
  return data.data.access_token;
}

// ── Discover cat folders ──────────────────────────────────────────────────────

/**
 * @returns {Promise<Array<{ status: string, name: string, slug: string, dir: string }>>}
 */
async function discoverCats() {
  const statusFolders = await listDirs(SOURCE_DIR);
  const cats = [];

  for (const folder of statusFolders) {
    if (folder.startsWith("_") || folder.startsWith(".")) continue;

    const status = STATUS_MAP[folder];
    if (!status) {
      log.warn(`Skipping unknown status folder: ${folder}`);
      continue;
    }

    const statusDir = join(SOURCE_DIR, folder);
    const catNames = await listDirs(statusDir);
    for (const name of catNames) {
      cats.push({
        status,
        name,
        slug: slugify(name),
        dir: join(statusDir, name),
      });
    }
  }

  return cats;
}

async function readDescription(catDir) {
  try {
    const text = await readFile(join(catDir, "opis.txt"), "utf8");
    return text.trim();
  } catch {
    return "";
  }
}

async function readPhotos(catDir) {
  const files = await listFiles(catDir);
  return files.filter((f) => IMAGE_EXTENSIONS.has(extname(f).toLowerCase())).sort();
}

// ── Import one cat ────────────────────────────────────────────────────────────

async function importCat(client, cat, existingSlugs) {
  const exists = existingSlugs.has(cat.slug);
  if (exists && !OVERWRITE) {
    log.warn(`${cat.name} (${cat.slug}) — already in Directus, skipping`);
    return "skipped";
  }

  const description = await readDescription(cat.dir);
  const photos = await readPhotos(cat.dir);

  const payload = {
    slug: cat.slug,
    name: cat.name,
    status: cat.status,
    gender: "unknown",
    category: "adult",
    description: description || `${cat.name} — opis zostanie wkrótce uzupełniony.`,
  };

  if (DRY_RUN) {
    log.ok(`[dry-run] ${exists ? "update" : "create"} ${cat.name} (status=${cat.status}, photos=${photos.length})`);
    return exists ? "updated" : "created";
  }

  // 1. Upload photos first so we can link them
  const uploadedFileIds = [];
  for (const file of photos) {
    const bytes = await readFile(join(cat.dir, file));
    const mime = mimeFromExt(extname(file));
    const uploaded = await client.upload(file, mime, bytes);
    if (uploaded?.id) uploadedFileIds.push(uploaded.id);
  }

  // 2. Create or update the cat record
  let catId;
  if (exists) {
    // find id by slug, patch core fields
    const existing = await client.get(`/items/cats?filter[slug][_eq]=${encodeURIComponent(cat.slug)}&fields=id&limit=1`);
    catId = existing?.data?.[0]?.id;
    if (!catId) throw new Error(`Cat with slug ${cat.slug} not found during update`);
    await client.patch(`/items/cats/${catId}`, payload);
  } else {
    const created = await client.post("/items/cats", payload);
    catId = created?.data?.id;
    if (!catId) throw new Error(`Failed to create cat ${cat.name}`);
  }

  // 3. Link photos through the cats_files junction
  for (const fileId of uploadedFileIds) {
    await client.post("/items/cats_files", {
      cats_id: catId,
      directus_files_id: fileId,
    });
  }

  log.ok(`${exists ? "Updated" : "Created"} ${cat.name} (${photos.length} photo${photos.length === 1 ? "" : "s"})`);
  return exists ? "updated" : "created";
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  log.info(`🐱 Import cats from ${SOURCE_DIR}`);
  log.info(`   Target: ${DIRECTUS_URL}`);
  if (DRY_RUN) log.info("   Mode:   DRY RUN (no changes)");
  if (OVERWRITE) log.info("   Mode:   OVERWRITE existing cats");

  try {
    await stat(SOURCE_DIR);
  } catch {
    log.fail(`Source directory not found: ${SOURCE_DIR}`);
    process.exit(1);
  }

  log.step("1. Authenticating");
  const token = await login();
  log.ok(`Authenticated as ${DIRECTUS_EMAIL}`);
  const client = createClient(token);

  log.step("2. Discovering cats on disk");
  const cats = await discoverCats();
  if (cats.length === 0) {
    log.warn("No cats found in source directory — nothing to do.");
    return;
  }
  log.ok(`Found ${cats.length} cat folder${cats.length === 1 ? "" : "s"}`);

  log.step("3. Fetching existing slugs");
  const existing = await client.get("/items/cats?fields=slug&limit=-1");
  const existingSlugs = new Set((existing?.data ?? []).map((c) => c.slug));
  log.ok(`${existingSlugs.size} cat${existingSlugs.size === 1 ? "" : "s"} already in Directus`);

  log.step("4. Importing");
  const tally = { created: 0, updated: 0, skipped: 0, failed: 0 };
  for (const cat of cats) {
    try {
      const outcome = await importCat(client, cat, existingSlugs);
      tally[outcome] += 1;
    } catch (err) {
      tally.failed += 1;
      log.fail(`${cat.name}: ${err.message}`);
    }
  }

  log.step("Summary");
  log.info(`  Created: ${tally.created}`);
  log.info(`  Updated: ${tally.updated}`);
  log.info(`  Skipped: ${tally.skipped}`);
  log.info(`  Failed:  ${tally.failed}`);

  if (tally.failed > 0) process.exit(2);
}

main().catch((err) => {
  log.fail(err.message);
  if (process.env.DEBUG) console.error(err);
  process.exit(1);
});
