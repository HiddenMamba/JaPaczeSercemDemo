import type { Metadata } from "next";
import { Amatic_SC, Inter } from "next/font/google";
import "./globals.css";
import { getMenuItems, getSocialLinks, getSiteSettings, getPageStyle, buildStyleVars, assetUrl } from "@/lib/directus";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SiteBanner } from "@/components/SiteBanner";

export const dynamic = "force-dynamic";

// ── Typography ────────────────────────────────────────────────────────────────
// Amatic SC is the brand display font used for the logo and page titles;
// Inter carries body copy. Both subsets include Latin Extended for Polish
// diacritics so e.g. "ę" and "ł" render correctly.
// NB: these CSS variable names must NOT collide with Tailwind's own
// `--font-sans` / `--font-serif` theme tokens, otherwise the @theme block
// in globals.css would reference itself.
const amaticSc = Amatic_SC({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-amatic",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: {
      default: process.env.NEXT_PUBLIC_SITE_NAME ?? "Ja Pacze Sercem",
      template: `%s | ${process.env.NEXT_PUBLIC_SITE_NAME ?? "Ja Pacze Sercem"}`,
    },
    description: "Fundacja adopcyjna - adoptuj kota i daj mu dom na zawsze.",
    openGraph: {
      locale: "pl_PL",
      type: "website",
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [menuItems, socialLinks, siteSettings, pageStyle] = await Promise.all([
    getMenuItems(),
    getSocialLinks(),
    getSiteSettings(),
    getPageStyle(),
  ]);
  const logoUrl = siteSettings.logo ? assetUrl(siteSettings.logo.id) : null;
  const styleVars = buildStyleVars(pageStyle);

  // Inject CSS vars as a <style> block so they apply before first paint (no flash)
  const cssVarBlock = Object.entries(styleVars).length > 0
    ? `:root{${Object.entries(styleVars).map(([k, v]) => `${k}:${v}`).join(";")}}`
    : "";

  return (
    <html lang="pl">
      <head>
        {cssVarBlock && (
          <style dangerouslySetInnerHTML={{ __html: cssVarBlock }} />
        )}
      </head>
      <body
        className={`${amaticSc.variable} ${inter.variable} font-sans`}
        suppressHydrationWarning
      >
        <div className="min-h-screen flex flex-col bg-[var(--ps-bg,#ffffff)] text-[var(--ps-text,#111827)] antialiased">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 btn-primary z-50"
          >
            Przejdź do treści
          </a>
          <SiteBanner settings={siteSettings} />
          <Navbar
            menuItems={menuItems}
            siteName={siteSettings.site_name}
            logoUrl={logoUrl}
          />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer socialLinks={socialLinks} />
        </div>
      </body>
    </html>
  );
}
