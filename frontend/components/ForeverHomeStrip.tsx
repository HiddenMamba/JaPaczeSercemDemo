"use client";

/**
 * ForeverHomeStrip
 * ────────────────────────────────────────────────────────────────────────────
 * Horizontal carousel of "forever home" cat photos shown on the homepage.
 *
 * Replaces the old white-box/scrollbar layout with a flush edge-to-edge
 * carousel: overlay arrows, snap-scrolling, gradient edge fades.
 *
 * Performance notes:
 *   - We use the browser's native CSS scroll-snap instead of a JS library
 *     (framer-motion / embla / swiper) so there's zero JS layout work per
 *     frame. Only the arrow clicks run JS (one `scrollBy` call each).
 *   - next/image lazy-loads tiles that aren't yet in view.
 *   - Autoscroll pauses on hover/focus (accessibility + saves CPU when
 *     the user is reading a tile).
 *   - Each tile is `w-72` with `snap-start`; up to 2× overscan is fine
 *     for hundreds of photos.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { assetUrl } from "@/lib/directus";
import { ImageLightbox, LightboxTrigger } from "./ImageLightbox";
import { buildCatProfileHref } from "@/lib/cat-status";
import type { ForeverHomePhoto } from "@/lib/types";

interface Props {
  photos: ForeverHomePhoto[];
}

function formatPublishedAt(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("pl-PL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function ForeverHomeStrip({ photos }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();

  const lightboxPhotos = useMemo(
    () => photos.map((item) => ({
      id: item.photo.id,
      alt: item.caption ?? (item.cat ? `${item.cat.name} w domu stałym` : "Kot w domu stałym"),
      title: item.cat?.name ?? "Kot w domu stałym",
      href: item.cat ? buildCatProfileHref(item.cat.slug, pathname) : null,
    })),
    [photos, pathname]
  );

  const shouldAnimate = photos.length > 1;
  // One tile width + its gap. Kept as a single source of truth so the
  // arrow buttons and snap size agree.
  const TILE_WIDTH = 288; // Tailwind w-72
  const TILE_GAP = 16;    // Tailwind gap-4
  const cardStep = TILE_WIDTH + TILE_GAP;

  useEffect(() => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollLeft = 0;
  }, [photos]);

  useEffect(() => {
    if (!shouldAnimate || isPaused) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const maxScrollLeft = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    if (maxScrollLeft === 0) return;

    let frameId = 0;
    const tick = () => {
      if (!scrollerRef.current) return;
      const nextScrollLeft = Math.min(scrollerRef.current.scrollLeft + 0.35, maxScrollLeft);
      scrollerRef.current.scrollLeft = nextScrollLeft;
      if (nextScrollLeft < maxScrollLeft) {
        frameId = window.requestAnimationFrame(tick);
      }
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [isPaused, photos.length, shouldAnimate]);

  const scrollByAmount = (direction: 1 | -1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({ left: direction * cardStep, behavior: "smooth" });
  };

  if (photos.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[var(--radius-xl)] border border-dashed border-[var(--border-subtle)] bg-[var(--surface-1)] px-6 py-12 text-center text-[var(--text-muted)] max-w-prose mx-auto"
      >
        Brak opublikowanych zdjęć z domów stałych.
      </div>
    );
  }

  return (
    <>
      {/* Carousel container. `relative` anchors the overlay arrows + edge
          gradients; `group` lets the arrows fade in only on hover/focus. */}
      <div
        className="relative group"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
      >
        {/* Left arrow — absolutely-positioned overlay. Swiss-editorial
            circular control: hairline border on surface-1 anchors
            elevation; transition-opacity/transform split out so motion
            preferences are respected. */}
        <button
          type="button"
          aria-label="Przewiń zdjęcia w lewo"
          onClick={() => scrollByAmount(-1)}
          className="absolute left-2 top-1/2 -translate-y-1/2 z-10
                     flex h-11 w-11 items-center justify-center rounded-[var(--radius-full)]
                     bg-[var(--surface-1)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]
                     opacity-0 group-hover:opacity-100 focus:opacity-100
                     transition-opacity transition-transform motion-reduce:transition-none motion-reduce:transform-none
                     hover:scale-105 active:translate-y-px
                     disabled:cursor-not-allowed disabled:opacity-60
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          <span aria-hidden="true" className="text-xl leading-none">←</span>
        </button>

        {/* Right arrow. */}
        <button
          type="button"
          aria-label="Przewiń zdjęcia w prawo"
          onClick={() => scrollByAmount(1)}
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10
                     flex h-11 w-11 items-center justify-center rounded-[var(--radius-full)]
                     bg-[var(--surface-1)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]
                     opacity-0 group-hover:opacity-100 focus:opacity-100
                     transition-opacity transition-transform motion-reduce:transition-none motion-reduce:transform-none
                     hover:scale-105 active:translate-y-px
                     disabled:cursor-not-allowed disabled:opacity-60
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          <span aria-hidden="true" className="text-xl leading-none">→</span>
        </button>

        {/* Edge fades — pure CSS, zero JS cost. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-12 z-10
                     bg-gradient-to-r from-[var(--surface-0)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-12 z-10
                     bg-gradient-to-l from-[var(--surface-0)] to-transparent"
        />

        {/* The actual scroller. CSS scroll-snap keeps tiles aligned with
            no JS per-frame, so this stays cheap even with hundreds of
            photos. next/image handles lazy-loading. */}
        <div
          ref={scrollerRef}
          className="overflow-x-auto scrollbar-hide snap-x snap-mandatory scroll-smooth"
          style={{
            // Hide scrollbars across browsers without a plugin.
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          <div className="flex gap-4 pb-1">
            {photos.map((item, index) => {
              const publishedAt = formatPublishedAt(item.published_at);
              return (
                <div key={`${item.id}-${index}`} className="w-72 shrink-0 snap-start">
                  <div className="aspect-[4/3] relative overflow-hidden rounded-[var(--radius-xl)] bg-[var(--interactive)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)]">
                    <LightboxTrigger onOpen={() => setLightboxIndex(index)} className="absolute inset-0">
                      <Image
                        src={assetUrl(item.photo.id)}
                        alt={item.caption ?? (item.cat ? `${item.cat.name} w domu stałym` : "Kot w domu stałym")}
                        fill
                        className="object-cover transition-transform duration-500 hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
                        sizes="288px"
                      />
                    </LightboxTrigger>

                    {publishedAt && (
                      <div className="absolute top-3 left-3 rounded-[var(--radius-full)] bg-[var(--surface-1)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] pointer-events-none tabular-nums">
                        {publishedAt}
                      </div>
                    )}

                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 text-white pointer-events-none">
                      <p className="text-lg font-semibold leading-snug">{item.cat?.name ?? "Kot w domu stałym"}</p>
                      {item.caption && (
                        <p className="mt-1 text-sm text-white/85 line-clamp-2">{item.caption}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lightbox stays outside the carousel so its own AnimatePresence
          doesn't interact with the strip (same lesson as CatSlideout). */}
      <ImageLightbox
        photos={lightboxPhotos}
        alt="Koty w domach stałych"
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        showTitle
      />
    </>
  );
}
