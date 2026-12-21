"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { assetUrl } from "@/lib/directus";
import { CatSlideout } from "./CatSlideout";
import { CatPlaceholder } from "./CatPlaceholder";
import type { CatResolved } from "@/lib/types";

interface Props {
  /** Cats to display. Sorting is the caller's responsibility. */
  cats: CatResolved[];
  /** Placeholder for the search input. */
  searchPlaceholder?: string;
  /**
   * Context suffix for the count line, e.g. "w swoich domach" →
   * "3 koty w swoich domach." Kept as a string (not a function) so this
   * component can be used from a server component without hitting the
   * "functions can't cross the server/client boundary" error.
   */
  countSuffix?: string;
  /** Optional per-tile caption map keyed by cat id. */
  captions?: Record<string, string | null | undefined>;
  /** Empty-state message when there are no cats at all (not just filtered). */
  emptyLabel?: string;
}

/**
 * Searchable photo grid of cats that opens a `CatSlideout` on tap.
 *
 * Shared between the "Za tęczowym mostem" (memorial) and "Koty w domach
 * stałych" (adopted) pages — the two have identical interaction and layout,
 * so duplicating the grid would be pure slop.
 */
export function CatGridWithSearch({
  cats,
  searchPlaceholder = "Szukaj po imieniu…",
  countSuffix,
  captions,
  emptyLabel = "Brak kotów do pokazania.",
}: Props) {
  const [search, setSearch] = useState("");
  const [openCatId, setOpenCatId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return cats;
    return cats.filter((cat) => cat.name.toLowerCase().includes(query));
  }, [cats, search]);

  const activeCat = openCatId ? cats.find((c) => c.id === openCatId) ?? null : null;

  if (cats.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[var(--radius-xl)] border border-dashed border-[var(--border-subtle)] bg-[var(--surface-1)] px-6 py-16 text-center text-[var(--text-muted)] max-w-prose mx-auto"
      >
        {emptyLabel}
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 max-w-sm">
        <label htmlFor="cat-grid-search" className="sr-only">Szukaj po imieniu</label>
        <input aria-label="Szukaj po imieniu"
          id="cat-grid-search"
          type="search"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px motion-reduce:transition-none motion-reduce:transform-none"
        />
      </div>

      <p className="text-sm text-[var(--text-muted)] mb-6" aria-live="polite">
        {filtered.length === 0
          ? "Nie znaleziono kotów o takim imieniu."
          : (
            <>
              <span className="tabular-nums">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "kot" : "kotów"}
              {countSuffix ? " " + countSuffix : ""}.
            </>
          )}
      </p>

      {filtered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {filtered.map((cat) => (
            <CatTile
              key={cat.id}
              cat={cat}
              onOpen={() => setOpenCatId(cat.id)}
              caption={captions?.[cat.id] ?? null}
            />
          ))}
        </div>
      )}

      {activeCat && (
        <CatSlideout
          cat={activeCat}
          open={openCatId === activeCat.id}
          onClose={() => setOpenCatId(null)}
        />
      )}
    </>
  );
}

interface TileProps {
  cat: CatResolved;
  caption: string | null;
  onOpen: () => void;
}

function CatTile({ cat, caption, onOpen }: TileProps) {
  const photo = cat.photos[0];

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex flex-col items-stretch text-left rounded-[var(--radius-xl)] active:translate-y-px motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-60"
      aria-label={`Otwórz profil kota ${cat.name}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-xl)] bg-[var(--interactive)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] transition-shadow transition-transform motion-reduce:transition-none motion-reduce:transform-none group-hover:shadow-[var(--shadow-md)] group-hover:-translate-y-0.5">
        {photo ? (
          <Image
            src={assetUrl(photo.id)}
            alt={`Zdjęcie kota ${cat.name}`}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
            sizes="(min-width:1280px) 20vw, (min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw"
          />
        ) : (
          <CatPlaceholder className="w-full h-full text-[var(--text-muted)]" label={cat.name} />
        )}
      </div>

      <div className="mt-3 text-center">
        <p className="font-display text-2xl leading-[1.1] text-[var(--text-primary)]">{cat.name}</p>
        {caption && <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">{caption}</p>}
      </div>
    </button>
  );
}
