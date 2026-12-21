// ─── Page content from Directus singletons ──────────────────────────────────
// Only the homepage lives in a dedicated singleton because its layout is
// genuinely structural (Hero + stats + 3 slotted section widgets). Every
// other page (koty, aktualnosci, wesprzyj, kontakt) uses the shared `pages`
// collection with slug + title + rich HTML content — see `getPage(slug)` in
// `lib/directus.ts` — so non-technical editors get the same WYSIWYG
// experience there as they already do for "O nas".
//
// Pattern:
//     10|//   1. HOMEPAGE_DEFAULTS mirrors the current hardcoded copy so a fresh
//      install (or a lost Directus) still renders identical text.
//   2. `getHomepageContent` overlays non-empty CMS strings onto those
//      defaults, so partial edits never produce blanks.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import { readSingleton } from "@directus/sdk";
import { directus } from "./directus";

export const HOMEPAGE_DEFAULTS = {
  hero_eyebrow: "Fundacja adopcyjna",
  hero_title: "Daj kotu dom na zawsze",
  hero_subtitle:
    "Przeglądaj nasze koty szukające kochających rodzin i otwórz swoje serce. Każdy z nich ma własną historię — poznaj ją.",
  hero_cta_primary_label: "Poznaj nasze koty",
  hero_cta_randomize_label: "Pokaż mi losowego kota",
  hero_cta_support_label: "lub zobacz, jak możesz nas wesprzeć →",
  featured_cats_heading: "Wyróżnione koty",
  news_heading: "Ostatnie aktualności",
  stats_available_label: "Kotów szuka domu",
  stats_adopted_label: "Kotów znalazło dom",
  stats_years_label: "Lat działalności",
  forever_home_heading: "Koty w domach stałych",
  forever_home_subtitle: "Najnowsze zdjęcia naszych podopiecznych, które już są u siebie.",
} as const;

export type HomepageContent = { -readonly [K in keyof typeof HOMEPAGE_DEFAULTS]: string };

export async function getHomepageContent(): Promise<HomepageContent> {
  const defaults: HomepageContent = { ...HOMEPAGE_DEFAULTS };
  try {
    const row = (await directus.request(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      readSingleton("homepage" as any, {
        fields: Object.keys(defaults),
      }),
    )) as Partial<Record<keyof HomepageContent, unknown>> | null;

    if (!row) return defaults;

    const result = { ...defaults };
    for (const key of Object.keys(defaults) as (keyof HomepageContent)[]) {
      const value = row[key];
      if (typeof value === "string" && value.trim().length > 0) {
        result[key] = value;
      }
    }
    return result;
  } catch (error) {
    console.error("getHomepageContent error:", error);
    return defaults;
  }
}
