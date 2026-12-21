import type { Metadata } from "next";
import { Amatic_SC, Inter, Source_Serif_4, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { getMenuItems, getSocialLinks, getSiteSettings, getPageStyle, buildStyleVars, assetUrl } from "@/lib/directus";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SiteBanner } from "@/components/SiteBanner";

export const dynamic = "force-dynamic";

// ── Typography ────────────────────────────────────────────────────────────────
// Swiss-editorial preset font stack:
//   - Source Serif 4 → display headings (replaces Amatic SC as the primary
//     display face). Carries the editorial voice.
//   - Inter → body copy and UI chrome.
//   - IBM Plex Mono → tabular numerics, timestamps, metadata.
//   - Amatic SC kept as a legacy handwritten accent for the logo wordmark
//     and anywhere the foundation voice specifically wants a hand-lettered
//     feel; not used for body/UI headings anymore.
// All subsets include Latin Extended so Polish diacritics render correctly.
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

const sourceSerif = Source_Serif_4({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-source-serif",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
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
        className={`${amaticSc.variable} ${inter.variable} ${sourceSerif.variable} ${ibmPlexMono.variable} font-sans`}
        suppressHydrationWarning
      >
        <div className="min-h-screen flex flex-col bg-[var(--surface-0)] text-[var(--text-primary)] antialiased">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 btn-primary z-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            Przejdź do treści
          </a>
          <SiteBanner settings={siteSettings} />
          <Navbar
            menuItems={menuItems}
            siteName={siteSettings.site_name}
            logoUrl={logoUrl}
          />
          <main
            id="main-content"
            className="flex-1 mx-auto w-full max-w-[var(--content-max,1320px)] px-[var(--content-inset,24px)]"
          >
            {children}
          </main>
          <Footer socialLinks={socialLinks} />
        </div>
      </body>
    </html>
  );
}
