"use client";

import { useMemo, useState } from "react";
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

export function ForeverHomeGallery({ photos }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {photos.map((item, index) => {
          const publishedAt = formatPublishedAt(item.published_at);

          return (
            <div key={item.id} className="w-full">
              <div className="aspect-[4/3] relative overflow-hidden rounded-[var(--radius-xl)] bg-[var(--interactive)] border border-[var(--border-subtle)]">
                <LightboxTrigger onOpen={() => setLightboxIndex(index)} className="absolute inset-0">
                  <Image
                    src={assetUrl(item.photo.id)}
                    alt={item.caption ?? (item.cat ? `${item.cat.name} w domu stałym` : "Kot w domu stałym")}
                    fill
                    className="object-cover transition-transform duration-300 hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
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
