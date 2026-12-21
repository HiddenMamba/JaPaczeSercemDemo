"use client";

import { useState } from "react";
import Image from "next/image";
import type { SiteSettings } from "@/lib/directus";

/*
 * Semantic role mapping for the banner background colour.
 *
 * Directus still exposes the historic colour names (`orange`, `red`,
 * `green`, `blue`, `purple`) in the CMS select to avoid a schema change
 * mid-rewrite, but internally each name is routed to one of the five
 * swiss-editorial semantic roles so editors cannot accidentally emit an
 * uncontrolled accent. `orange` → promo (brand), `red` → danger,
 * `green` → success, `blue` → info, `purple` → info (no distinct
 * semantic role in this preset; purple collapses into info).
 */
const BANNER_ROLES: Record<string, { bg: string; fg: string }> = {
  // Default promo style uses the brand accent via CSS vars.
  orange: { bg: "var(--accent)",  fg: "var(--accent-foreground)" },
  red:    { bg: "var(--danger)",  fg: "var(--accent-foreground)" },
  green:  { bg: "var(--success)", fg: "var(--accent-foreground)" },
  blue:   { bg: "var(--info)",    fg: "var(--accent-foreground)" },
  purple: { bg: "var(--info)",    fg: "var(--accent-foreground)" },
};

const directusUrl = process.env.NEXT_PUBLIC_DIRECTUS_URL ?? "http://localhost:8055";

interface Props {
  settings: SiteSettings & { banner_image?: { id: string; width?: number; height?: number } | null };
}

export function SiteBanner({ settings }: Props) {
  const [dismissed, setDismissed] = useState(false);

  if (!settings.banner_enabled || dismissed) return null;
  if (!settings.banner_text && !settings.banner_image) return null;

  const role = BANNER_ROLES[settings.banner_color] ?? BANNER_ROLES.orange;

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
      style={{ backgroundColor: role.bg, color: role.fg }}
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
