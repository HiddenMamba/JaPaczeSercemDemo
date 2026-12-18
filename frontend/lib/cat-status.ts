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
