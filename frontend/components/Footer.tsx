import Link from "next/link";
import type { SocialLink } from "@/lib/types";
import { SocialIcon, platformLabel } from "./SocialIcon";

// Order matches the top navbar (see Navbar.tsx DEFAULT_ITEMS). "Adoptuj
// kota" stays pinned at the top of the footer column because it's the
// primary conversion link — same placement as the navbar's CTA button.
const NAV_LINKS = [
  { href: "/koty",                     label: "Adoptuj kota" },
  { href: "/o-nas",                    label: "O nas" },
  { href: "/aktualnosci",              label: "Aktualności" },
  { href: "/koty-w-domach-stalych",    label: "Koty w domach stałych" },
  { href: "/koty-za-teczowym-mostem",  label: "Za tęczowym mostem" },
  { href: "/kontakt",                  label: "Kontakt" },
  { href: "/wesprzyj-nas",             label: "Wesprzyj nas" },
];

interface Props {
  socialLinks: SocialLink[];
}

export function Footer({ socialLinks }: Props) {
  const year = new Date().getFullYear();
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "Ja Pacze Sercem";

  return (
    <footer className="text-neutral-400 mt-auto" style={{ backgroundColor: "var(--ps-footer-bg, #221b15)" }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-10">
          <div>
            <p className="font-serif text-2xl text-neutral-100 mb-3">{siteName}</p>
            <p className="text-sm text-neutral-400 max-w-xs leading-relaxed">
              Szukamy domów dla kotów potrzebujących miłości.
            </p>
          </div>

          <div>
            <h3 className="text-neutral-200 font-medium mb-3 text-xs uppercase tracking-[0.2em]">Strony</h3>
            <ul className="space-y-2 text-sm">
              {NAV_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="footer-link transition">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {socialLinks.length > 0 && (
            <div>
              <h3 className="text-neutral-200 font-medium mb-3 text-xs uppercase tracking-[0.2em]">Obserwuj nas</h3>
              <div className="flex flex-wrap gap-4">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-link inline-flex items-center gap-2 text-sm transition"
                    aria-label={platformLabel(link.platform)}
                  >
                    <SocialIcon platform={link.platform} size={18} />
                    <span>{platformLabel(link.platform)}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-neutral-800 pt-6 text-xs text-neutral-500 flex flex-wrap justify-between gap-3">
          <span>© {year} {siteName}</span>
          <span>Wszelkie prawa zastrzeżone</span>
        </div>
      </div>
    </footer>
  );
}
