/** Cat adoption status - keep in sync with Directus `cats.status` choices. */
export const CAT_STATUSES = [
  "available",
  "inTreatment",
  "virtual",
  "adopted",
  "rainbow",
] as const;

export type CatStatus = (typeof CAT_STATUSES)[number];

export const STATUS_LABELS: Record<CatStatus, string> = {
  available: "Dostępny",
  inTreatment: "W trakcie leczenia",
  virtual: "Adopcja wirtualna",
  adopted: "Adoptowany",
  rainbow: "Za tęczowym mostem",
};

/**
 * Statuses the main "Adoptuj kota" browser lets the visitor pick between.
 * `rainbow` lives in a dedicated memorial gallery and is intentionally
 * omitted from the adoption flow.
 */
export const ADOPTION_BROWSE_STATUSES: readonly CatStatus[] = [
  "available",
  "inTreatment",
  "virtual",
  "adopted",
];

/**
 * Statuses pre-selected by default in the main browser (what visitors see
 * before touching any filter). Rainbow + adopted are hidden by default.
 */
export const DEFAULT_BROWSE_STATUSES: readonly CatStatus[] = [
  "available",
  "inTreatment",
  "virtual",
];

/** Statuses that make sense as an adoption target. */
export function isAdoptable(status: CatStatus): boolean {
  return status === "available" || status === "virtual";
}

/**
 * The list page a cat profile logically came from. Used by the back-link
 * on `/koty/[slug]` so that opening a profile from the memorial gallery or
 * the forever-home gallery returns to that gallery, not the main adoption
 * list.
 *
 * Resolution order:
 *   1. Explicit `from` query param — set by the listing pages via
 *      `?from=/koty-w-domach-stalych` etc. Honours what the visitor
 *      actually navigated from, which matters when the same status
 *      (e.g. `adopted`) is reachable from multiple lists.
 *   2. Status-based fallback — covers deep-links, direct URL entry,
 *      share links, and SEO crawls that have no `from`.
 *
 * The explicit `from` is whitelisted against known list paths so it can't
 * be used as an open-redirect vector.
 */
export interface CatListOrigin {
  href: string;
  label: string;
}

const KNOWN_ORIGINS: Record<string, CatListOrigin> = {
  "/koty":                    { href: "/koty",                    label: "Powrót do listy" },
  "/koty-w-domach-stalych":   { href: "/koty-w-domach-stalych",   label: "Koty w domach stałych" },
  "/koty-za-teczowym-mostem": { href: "/koty-za-teczowym-mostem", label: "Za tęczowym mostem" },
};

/** Paths from which a cat profile link should carry a `from` query. */
export const CAT_LIST_PATHS = Object.keys(KNOWN_ORIGINS) as readonly string[];

export function getCatListOrigin(
  status: CatStatus,
  from?: string | string[] | null,
): CatListOrigin {
  // 1. honour explicit, whitelisted `from`
  if (typeof from === "string" && from in KNOWN_ORIGINS) {
    return KNOWN_ORIGINS[from];
  }
  // 2. status-based fallback
  switch (status) {
    case "rainbow":
      return KNOWN_ORIGINS["/koty-za-teczowym-mostem"];
    case "adopted":
      return KNOWN_ORIGINS["/koty-w-domach-stalych"];
    default:
      return KNOWN_ORIGINS["/koty"];
  }
}

/**
 * Build a `/koty/<slug>` href that carries the visitor's current list
 * path as a `from=` query, so the profile's back-link can return to it.
 * Returns the bare href when the current pathname isn't a known list.
 */
export function buildCatProfileHref(slug: string, fromPath: string | null): string {
  if (fromPath && CAT_LIST_PATHS.includes(fromPath)) {
    return `/koty/${slug}?from=${encodeURIComponent(fromPath)}`;
  }
  return `/koty/${slug}`;
}
