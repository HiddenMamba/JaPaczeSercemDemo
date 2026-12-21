"use client";

import { memo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { assetUrl } from "@/lib/directus";
import { CatSlideout } from "./CatSlideout";
import { CatPlaceholder } from "./CatPlaceholder";
import { ImageLightbox, LightboxTrigger } from "./ImageLightbox";
import type { CatResolved } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/cat-category";
import { GENDER_LABELS } from "@/lib/cat-gender";
import { STATUS_LABELS, buildCatProfileHref } from "@/lib/cat-status";

interface Props {
  cat: CatResolved;
}

function CatCardImpl({ cat }: Props) {
  const [slideoutOpen, setSlideoutOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const mainPhoto = cat.photos[0];
  // Carry current list path through to the profile so its back-link
  // returns here, even when the same status lives on multiple lists.
  const profileHref = buildCatProfileHref(cat.slug, usePathname());

  const ageLabel = cat.date_of_birth
    ? `${cat.age_years > 0 ? `${cat.age_years} l. ` : ""}${cat.age_months} mies.`
    : null;

  return (
    <>
      {/*
        Semantic container. Prior version was `<div onClick>` with nested
        interactive children (image button + two actions), which violates
        both the button-in-button HTML rule and SLOP-UX-001. The card is
        now a non-interactive <article> with two discoverable actions —
        "Podgląd" opens the slideout, "Pełny profil" navigates. The whole
        card is no longer a click target, which also lets users select
        text on the tile.
      */}
      <article className="card group" aria-label={`Karta kota ${cat.name}`}>
        <div className="aspect-[4/3] relative bg-[var(--interactive)] overflow-hidden">
          {mainPhoto ? (
            <LightboxTrigger onOpen={() => setLightboxIndex(0)} className="absolute inset-0">
              <Image
                src={assetUrl(mainPhoto.id)}
                alt={`Zdjęcie kota ${cat.name}`}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              />
            </LightboxTrigger>
          ) : (
            <CatPlaceholder className="w-full h-full text-[var(--text-muted)]" label={cat.name} />
          )}
          <div className="absolute top-3 left-3 pointer-events-none">
            <span className={`badge-${cat.status}`}>{STATUS_LABELS[cat.status]}</span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <h3 className="leading-tight text-[var(--text-primary)]">{cat.name}</h3>
            <span className="eyebrow shrink-0">
              {CATEGORY_LABELS[cat.category]}
            </span>
          </div>

          <p className="eyebrow mb-3 tabular-nums">
            {GENDER_LABELS[cat.gender]}
            {ageLabel && <span> · {ageLabel}</span>}
          </p>

          {cat.traits.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {cat.traits.slice(0, 3).map((trait) => (
                <span
                  key={trait.id}
                  className="badge text-xs bg-[var(--interactive)] text-[var(--text-primary)]"
                >
                  {trait.icon} {trait.label}
                </span>
              ))}
              {cat.traits.length > 3 && (
                <span className="badge text-xs bg-[var(--interactive)] text-[var(--text-muted)]">+{cat.traits.length - 3}</span>
              )}
            </div>
          )}

          <p className="text-sm text-[var(--text-muted)] line-clamp-2">{cat.description}</p>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              className="flex-1 btn-secondary py-2 text-xs justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => setSlideoutOpen(true)}
              aria-label={`Podgląd kota ${cat.name}`}
            >
              Podgląd
            </button>
            <Link
              href={profileHref}
              className="flex-1 btn-primary py-2 text-xs justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              aria-label={`Pełny profil kota ${cat.name}`}
            >
              Pełny profil
            </Link>
          </div>
        </div>
      </article>

      <CatSlideout cat={cat} open={slideoutOpen} onClose={() => setSlideoutOpen(false)} />

      <ImageLightbox
        photos={cat.photos}
        alt={cat.name}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}

/**
 * Memoised so filtering/sorting a thousand cats doesn't re-render every
 * tile on each keystroke. The `cat` prop reference is stable across renders
 * because `CatBrowser` filters from the parent `cats` array without creating
 * new objects, so React's default shallow compare is exactly what we want.
 */
export const CatCard = memo(CatCardImpl, (prev, next) => prev.cat === next.cat);
