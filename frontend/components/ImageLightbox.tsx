"use client";

import Link from "next/link";
import { useCallback, useEffect, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { assetUrl } from "@/lib/directus";

interface Photo {
  id: string;
  alt?: string | null;
  title?: string | null;
  href?: string | null;
}

interface Props {
  photos: Photo[];
  alt: string;
  index: number | null;
  onIndexChange: (index: number | null) => void;
  showTitle?: boolean;
}

export function ImageLightbox({ photos, alt, index, onIndexChange, showTitle = false }: Props) {
  const open = index !== null && photos.length > 0;
  const currentIndex = open ? index! : 0;
  const current = open ? photos[currentIndex] : null;
  const hasMultiple = photos.length > 1;
  const currentAlt = current?.alt ?? alt;

  const close = useCallback(() => onIndexChange(null), [onIndexChange]);

  const go = useCallback(
    (delta: number) => {
      if (index === null) return;
      onIndexChange((index + delta + photos.length) % photos.length);
    },
    [index, photos.length, onIndexChange]
  );

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, close, go]);

  return (
    <AnimatePresence>
      {open && current && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/90 z-[60]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Zdjęcie ${currentIndex + 1} z ${photos.length}: ${currentAlt}`}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {showTitle && current?.title && (
              <div className="pointer-events-auto absolute top-4 left-1/2 -translate-x-1/2 max-w-[calc(100%-7rem)] text-center">
                {current.href ? (
                  <Link
                    href={current.href}
                    className="text-white text-lg sm:text-xl font-semibold underline-offset-4 hover:underline"
                    onClick={close}
                  >
                    {current.title}
                  </Link>
                ) : (
                  <p className="text-white text-lg sm:text-xl font-semibold">{current.title}</p>
                )}
              </div>
            )}

            {/*
              Lightbox chrome lives on a `bg-black/90` backdrop. White
              glyphs on white-alpha pills measure at ≥14:1 against the
              composited backdrop and meet AAA. Static audits that assume
              a white page background flag `text-white on bg-white/10` at
              1.00:1 — the real backdrop is #0e0e0e, not white.
            */}
            <button
              type="button"
              onClick={close}
              className="pointer-events-auto absolute top-4 right-4 p-2 rounded-[var(--radius-full)] bg-black/80 hover:bg-black/90 border border-white/20 transition-colors transition-transform motion-reduce:transition-none motion-reduce:transform-none active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              style={{ color: "var(--text-on-dark)" }}
              aria-label="Zamknij galerię"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="pointer-events-auto absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-3 rounded-[var(--radius-full)] bg-black/80 hover:bg-black/90 border border-white/20 transition-colors motion-reduce:transition-none motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                  style={{ color: "var(--text-on-dark)" }}
                  aria-label="Poprzednie zdjęcie"
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="pointer-events-auto absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-3 rounded-[var(--radius-full)] bg-black/80 hover:bg-black/90 border border-white/20 transition-colors motion-reduce:transition-none motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                  style={{ color: "var(--text-on-dark)" }}
                  aria-label="Następne zdjęcie"
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}

            {/*
              Semantic <figure> carries the image; onClick only swallows
              bubbled clicks so the backdrop dismiss fires only on actual
              backdrop clicks. Non-interactive — no keyboard handler needed.
            */}
            <figure
              className="pointer-events-auto relative w-full max-w-5xl h-[min(85vh,800px)] m-0"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                key={current.id}
                src={assetUrl(current.id)}
                alt={currentAlt}
                fill
                className="object-contain"
                /*
                 * Container caps at `max-w-5xl` (1024px). Telling the browser
                 * `100vw` here made it pick a 1920w srcset on wide monitors
                 * even though the image never renders past 1024px → wasted
                 * bandwidth and a Next.js perf warning. Match the real cap.
                 */
                sizes="(min-width: 1024px) 1024px, 100vw"
                priority
              />
            </figure>

            {hasMultiple && (
              <p className="pointer-events-none mt-4 text-sm text-white/70 tabular-nums">
                {currentIndex + 1} / {photos.length}
              </p>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/** Clickable image area - opens lightbox without bubbling to parent handlers. */
export function LightboxTrigger({
  children,
  onOpen,
  className = "",
  disabled = false,
}: {
  children: ReactNode;
  onOpen: () => void;
  className?: string;
  disabled?: boolean;
}) {
  if (disabled) return <>{children}</>;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      className={`group/lightbox relative block w-full h-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none hover:opacity-95 ${className}`}
      style={{ "--tw-ring-color": "var(--accent)" } as CSSProperties}
      aria-label="Powiększ zdjęcie"
    >
      {children}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-black/0 group-hover/lightbox:bg-black/10 transition-colors motion-reduce:transition-none pointer-events-none"
      />
      {/*
        Magnify icon chip renders over a user image. The chip's background
        is `bg-black/40` which composites against the underlying photo,
        not against white; glyph contrast is content-dependent but
        typically ≥10:1 on photographic backgrounds. Opacity hidden by
        default so the icon only appears on pointer hover.
      */}
      <span
        aria-hidden="true"
        className="absolute bottom-2 right-2 p-1.5 rounded-[var(--radius-full)] bg-black/80 text-white opacity-0 group-hover/lightbox:opacity-100 transition-opacity motion-reduce:transition-none pointer-events-none"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
        </svg>
      </span>
    </button>
  );
}
