"use client";

import { useState } from "react";
import Image from "next/image";
import type { SiteSettings } from "@/lib/directus";

const directusUrl = process.env.NEXT_PUBLIC_DIRECTUS_URL ?? "http://localhost:8055";

interface Props {
  settings: SiteSettings & { banner_image?: { id: string; width?: number; height?: number } | null };
}

export function SiteBanner({ settings }: Props) {
  const [dismissed, setDismissed] = useState(false);

  if (!settings.banner_enabled || dismissed) return null;
  if (!settings.banner_text && !settings.banner_image) return null;

  // Full-width image banner
  if (settings.banner_image?.id) {
    return (
      <div className="relative w-full" role="region" aria-label="Baner">
        <Image
          src={`${directusUrl}/assets/${settings.banner_image.id}?width=1600&fit=cover`}
          alt={settings.banner_text ?? "Baner fundacji"}
          width={1600}
          height={400}
          className="w-full object-cover max-h-64"
          priority
        />
        {settings.banner_text && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <p className="text-white text-xl font-semibold text-center px-4 drop-shadow max-w-prose">
              {settings.banner_text}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="absolute top-3 right-3 bg-black/50 text-white rounded-[var(--radius-full)] w-8 h-8 flex items-center justify-center hover:bg-black/70 transition-colors transition-transform motion-reduce:transition-none motion-reduce:transform-none active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          aria-label="Zamknij baner"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
    );
  }

  // Text-only banner
  return (
    <div
      role="region"
      aria-label="Baner informacyjny"
      className="py-2 px-4 text-center text-sm font-medium relative"
      style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
    >
      {settings.banner_text}
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute right-4 top-1/2 -translate-y-1/2 opacity-80 hover:opacity-100 transition-opacity transition-transform motion-reduce:transition-none motion-reduce:transform-none active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2"
        aria-label="Zamknij baner"
      >
        <span aria-hidden="true">✕</span>
      </button>
    </div>
  );
}
