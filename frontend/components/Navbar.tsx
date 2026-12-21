"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/directus";
import { CatPlaceholder } from "./CatPlaceholder";

interface Props {
  menuItems: NavItem[];
  siteName: string;
  logoUrl: string | null;
}

/**
 * Fallback top-bar used when Directus `menu_items` collection is empty.
 * Keep in sync with `directus/patch-menu-items.sh` so a seeded CMS and a
 * bare CMS show the same five links.
 */
const DEFAULT_ITEMS = [
  { id: "about",    label: "O nas",                 url: "/o-nas",                   open_in_new_tab: false },
  { id: "news",     label: "Aktualności",           url: "/aktualnosci",             open_in_new_tab: false },
  { id: "forever",  label: "Koty w domach stałych", url: "/koty-w-domach-stalych",   open_in_new_tab: false },
  { id: "rainbow",  label: "Za tęczowym mostem",    url: "/koty-za-teczowym-mostem", open_in_new_tab: false },
  { id: "contact",  label: "Kontakt",               url: "/kontakt",                 open_in_new_tab: false },
  { id: "support",  label: "Wesprzyj nas",          url: "/wesprzyj-nas",            open_in_new_tab: false },
];

export function Navbar({ menuItems, siteName, logoUrl }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const navItems = menuItems.length > 0
    ? menuItems.map((m) => ({ id: m.id, label: m.label ?? m.url, url: m.url, open_in_new_tab: m.open_in_new_tab }))
    : DEFAULT_ITEMS;

  return (
    <header className="sticky top-0 z-40 backdrop-blur nav-header">
      <nav className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={siteName} className="h-9 w-auto object-contain" />
          ) : (
            // Fixed-size wrapper keeps horizontal layout stable so the CTA
            // button next to the logo never wraps when no image is set.
            <CatPlaceholder
              className="h-9 w-9 shrink-0 text-[var(--accent)]"
              label={siteName}
            />
          )}
          {/*
            Wordmark intentionally uses the legacy Amatic SC brand voice
            (`.font-brand`) rather than the Swiss Editorial display face.
            Headings elsewhere pivot to Source Serif 4; the foundation
            name keeps its hand-lettered identity as the one bit of warm
            character in the top chrome.
          */}
          <span
            className="font-brand text-3xl md:text-4xl leading-none whitespace-nowrap tracking-normal"
            style={{ color: "var(--accent)" }}
          >
            {siteName}
          </span>
        </Link>

        {/* Desktop nav — shown from lg (≥1024px) because 5 Polish labels don't
            fit next to the logo + CTA button in the md breakpoint. */}
        <ul className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = pathname === item.url;
            return (
              <li key={item.id}>
                <Link
                  href={item.url}
                  aria-current={isActive ? "page" : undefined}
                  className={`px-3 py-2 rounded-[var(--radius-md)] text-sm font-medium whitespace-nowrap transition-colors motion-reduce:transition-none ${
                    isActive
                      ? "nav-active"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <Link
            href="/koty"
            className="hidden lg:inline-flex btn-primary py-2 px-4 text-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            Adoptuj kota
          </Link>
          <button
            type="button"
            className="lg:hidden p-2 rounded-[var(--radius-md)] text-[var(--text-muted)] hover:bg-[var(--interactive)] transition-colors motion-reduce:transition-none active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Zamknij menu" : "Otwórz menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div
          id="mobile-menu"
          className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--surface-0)] px-4 py-3"
        >
          <div className="space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.url;
              return (
                <Link
                  key={item.id}
                  href={item.url}
                  aria-current={isActive ? "page" : undefined}
                  className={`block px-4 py-2 rounded-[var(--radius-md)] text-sm font-medium transition-colors motion-reduce:transition-none ${
                    isActive
                      ? "text-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]"
                      : "text-[var(--text-primary)] hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                  }`}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
            <Link
              href="/koty"
              className="btn-primary flex w-full justify-center py-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => setMobileOpen(false)}
            >
              Adoptuj kota
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
