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
 * The list page a cat profile logically came from, based on its status.
 * Used by the back-link on `/koty/[slug]` so that opening a profile from
 * the memorial gallery or the forever-home gallery returns to that gallery,
 * not the main adoption list.
 *
 * Kept as pure data (no referrer sniffing, no client-side history) so the
 * server renders the correct link on first paint and SEO/share links work.
 */
export interface CatListOrigin {
  href: string;
  label: string;
}

export function getCatListOrigin(status: CatStatus): CatListOrigin {
  switch (status) {
    case "rainbow":
      return { href: "/koty-za-teczowym-mostem", label: "Za tęczowym mostem" };
    case "adopted":
      return { href: "/koty-w-domach-stalych", label: "Koty w domach stałych" };
    default:
      return { href: "/koty", label: "Powrót do listy" };
  }
}
