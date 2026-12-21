"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { assetUrl } from "@/lib/directus";
import { ImageLightbox, LightboxTrigger } from "./ImageLightbox";
import { CatPlaceholder } from "./CatPlaceholder";
import type { CatResolved } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/cat-category";
import { GENDER_LABELS } from "@/lib/cat-gender";
import { STATUS_LABELS, isAdoptable, buildCatProfileHref } from "@/lib/cat-status";

interface Props {
  cat: CatResolved;
  open: boolean;
  onClose: () => void;
}

export function CatSlideout({ cat, open, onClose }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  // Carry the list we were opened from so /koty/[slug]'s back-link
  // returns there instead of defaulting to /koty by status.
  const profileHref = buildCatProfileHref(cat.slug, usePathname());

  useEffect(() => {
    if (!open) setLightboxIndex(null);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const mainPhoto = cat.photos[0];

  return (
    // ImageLightbox is rendered as a sibling of AnimatePresence (not inside
    // its guarded children) because stacking two `<AnimatePresence>` trees —
    // one closing because `open` flipped to false, one still finishing its
    // own exit — races in Framer Motion and triggers a "removeChild of null"
    // crash. The lightbox handles its own visibility via `index === null`,
    // so leaving it always-mounted is safe and side-effect-free.
    <>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/50 z-50"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={onClose}
            />
          {/*
            Slideout panel: swiss-editorial elevation = hairline border on
            the LHS anchoring the panel to the viewport edge + layered
            shadow pair (sm ambient + md penumbra) rather than raw shadow-2xl.
            Body colour tokens replace the previous hex inline styles.
          */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Podgląd kota ${cat.name}`}
            className="fixed right-0 top-0 h-full w-full max-w-md z-50 flex flex-col overflow-y-auto bg-[var(--surface-1)] border-l border-[var(--border-subtle)] shadow-[var(--shadow-md)]"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
          >
            <div className="sticky top-0 border-b border-[var(--border-subtle)] bg-[var(--surface-0)] px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-2xl">{cat.name}</h2>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-[var(--radius-full)] text-[var(--text-muted)] hover:bg-[var(--interactive)] hover:text-[var(--text-primary)] transition-colors motion-reduce:transition-none active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                aria-label="Zamknij podgląd"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="aspect-[4/3] relative bg-[var(--interactive)] shrink-0">
              {mainPhoto ? (
                <LightboxTrigger onOpen={() => setLightboxIndex(0)} className="absolute inset-0">
                  <Image src={assetUrl(mainPhoto.id)} alt={`Zdjęcie kota ${cat.name}`} fill className="object-cover" sizes="448px" />
                </LightboxTrigger>
              ) : (
                <CatPlaceholder className="w-full h-full text-[var(--text-muted)]" label={cat.name} />
              )}
              <div className="absolute top-3 left-3 pointer-events-none">
                <span className={`badge-${cat.status}`}>{STATUS_LABELS[cat.status]}</span>
              </div>
            </div>

            <div className="p-6 flex-1">
              <p className="eyebrow mb-5 tabular-nums">
                {CATEGORY_LABELS[cat.category]} · {GENDER_LABELS[cat.gender]}
                {cat.date_of_birth && (
                  <> · {cat.age_years > 0 ? `${cat.age_years} l. ` : ""}{cat.age_months} mies.</>
                )}
              </p>

              {cat.traits.length > 0 && (
                <div className="mb-6">
                  <p className="eyebrow mb-2">Cechy szczególne</p>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.traits.map((trait) => (
                      <span
                        key={trait.id}
                        className="badge bg-[var(--interactive)] text-[var(--text-primary)]"
                      >
                        {trait.icon} {trait.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[var(--text-primary)] leading-relaxed mb-4 max-w-[65ch]">{cat.description}</p>

              {cat.story && (
                <blockquote className="border-l-2 border-[var(--accent)] pl-4 italic text-[var(--text-primary)] text-sm leading-relaxed my-6 max-w-[65ch]">
                  {cat.story}
                </blockquote>
              )}

              {cat.photos.length > 1 && (
                <div className="grid grid-cols-4 gap-2 mb-6">
                  {cat.photos.slice(1, 5).map((photo, i) => (
                    <div key={photo.id} className="aspect-square relative rounded-[var(--radius-md)] overflow-hidden bg-[var(--interactive)]">
                      <LightboxTrigger onOpen={() => setLightboxIndex(i + 1)} className="absolute inset-0">
                        <Image src={assetUrl(photo.id)} alt={`Zdjęcie ${i + 2} kota ${cat.name}`} fill className="object-cover" sizes="100px" />
                      </LightboxTrigger>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-3">
                <Link
                  href={profileHref}
                  className="btn-secondary flex-1 justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                  onClick={onClose}
                >
                  Pełny profil
                </Link>
                {isAdoptable(cat.status) && (
                  <Link
                    href={`/adoptuj?cat=${cat.slug}`}
                    className="btn-primary flex-1 justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={onClose}
                  >
                    Chcę adoptować
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
      </AnimatePresence>

      <ImageLightbox
        photos={cat.photos}
        alt={cat.name}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}
