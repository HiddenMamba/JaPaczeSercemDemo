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
import { ADOPTION_CTA_LABEL, adoptionHref } from "@/lib/adoption";
import { STATUS_LABELS, isAdoptable, buildCatProfileHref } from "@/lib/cat-status";

interface Props {
  cat: CatResolved;
  open: boolean;
  onClose: () => void;
}

export function CatSlideout({ cat, open, onClose }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  // Carry current list path through so the profile's back-link returns here.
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
          <motion.div
            className="fixed right-0 top-0 h-full w-full max-w-md bg-[var(--surface-1)] z-50 shadow-2xl flex flex-col overflow-y-auto"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
          >
            <div
              className="sticky top-0 border-b px-6 py-4 flex items-center justify-between z-10"
              style={{
                backgroundColor: "var(--ps-bg)",
                borderColor: "color-mix(in srgb, var(--ps-text) 10%, transparent)",
              }}
            >
              <h2 className="text-2xl">{cat.name}</h2>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-[var(--interactive)] transition text-[var(--text-muted)]" aria-label="Zamknij">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="aspect-[4/3] relative bg-[var(--interactive)] shrink-0">
              {mainPhoto ? (
                <LightboxTrigger onOpen={() => setLightboxIndex(0)} className="absolute inset-0">
                  <Image src={assetUrl(mainPhoto.id)} alt={cat.name} fill className="object-cover" sizes="448px" />
                </LightboxTrigger>
              ) : (
                <CatPlaceholder className="w-full h-full text-[var(--text-muted)]" label={cat.name} />
              )}
              <div className="absolute top-3 left-3 pointer-events-none">
                <span className={`badge-${cat.status}`}>{STATUS_LABELS[cat.status]}</span>
              </div>
            </div>

            <div className="p-6 flex-1">
              <p className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-5">
                {CATEGORY_LABELS[cat.category]} · {GENDER_LABELS[cat.gender]}
                {cat.date_of_birth && (
                  <> · {cat.age_years > 0 ? `${cat.age_years} l. ` : ""}{cat.age_months} mies.</>
                )}
              </p>

              {cat.traits.length > 0 && (
                <div className="mb-6">
                  <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">Cechy szczególne</p>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.traits.map((trait) => (
                      <span
                        key={trait.id}
                        className="badge"
                        style={{ backgroundColor: "var(--ps-primary-muted)", color: "var(--ps-primary-text)" }}
                      >
                        {trait.icon} {trait.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[var(--text-primary)] leading-relaxed mb-4">{cat.description}</p>

              {cat.story && (
                <blockquote
                  className="border-l-2 pl-4 italic text-[var(--text-primary)] text-sm leading-relaxed my-6"
                  style={{ borderColor: "var(--ps-primary)" }}
                >
                  {cat.story}
                </blockquote>
              )}

              {cat.photos.length > 1 && (
                <div className="grid grid-cols-4 gap-2 mb-6">
                  {cat.photos.slice(1, 5).map((photo, i) => (
                    <div key={photo.id} className="aspect-square relative rounded-lg overflow-hidden bg-[var(--interactive)]">
                      <LightboxTrigger onOpen={() => setLightboxIndex(i + 1)} className="absolute inset-0">
                        <Image src={assetUrl(photo.id)} alt={cat.name} fill className="object-cover" sizes="100px" />
                      </LightboxTrigger>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-3">
                <Link href={profileHref} className="btn-secondary justify-center" onClick={onClose}>
                  Pełny profil
                </Link>
                {isAdoptable(cat.status) && (
                  <Link href={adoptionHref(cat.slug)} className="btn-primary justify-center" onClick={onClose}>
                    {ADOPTION_CTA_LABEL}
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
