export const dynamic = "force-dynamic";
import Link from "next/link";
import { getCats, getArticles, getForeverHomePhotos, getHomepageStats, getSiteSettings } from "@/lib/directus";
import { getHomepageContent } from "@/lib/page-content";
import { CatCard } from "@/components/CatCard";
import { NewsCard } from "@/components/NewsCard";
import { CatRandomizerButton } from "@/components/CatRandomizer";
import { ForeverHomeStrip } from "@/components/ForeverHomeStrip";

export default async function HomePage() {
  const [cats, articles, siteSettings, foreverHomePhotos, content] = await Promise.all([
    getCats({ status: "available" }),
    getArticles(3),
    getSiteSettings(),
    getForeverHomePhotos(12),
    getHomepageContent(),
  ]);

  const stats = await getHomepageStats(siteSettings.cats_adopted_before_website);
  // Show newest cats first (by date_joined desc, then by id desc as fallback)
  const featuredCats = [...cats]
    .sort((a, b) => {
      const aDate = a.date_joined ?? "";
      const bDate = b.date_joined ?? "";
      if (bDate !== aDate) return bDate > aDate ? 1 : -1;
      return b.id > a.id ? 1 : -1;
    })
    .slice(0, 6);
  const yearsActive = siteSettings.founded_year
    ? new Date().getFullYear() - siteSettings.founded_year
    : null;

  return (
    <>
      {/* ── Hero ──
          Swiss-editorial display: eyebrow kerned at 0.08em (not 0.2em
          fashion tracking), fluid clamp display heading via the base
          h1 rule, measure capped at 65ch for the subtitle. */}
      <section className="relative py-24">
        <div className="relative max-w-3xl mx-auto text-center">
          <p className="eyebrow">
            {content.hero_eyebrow}
          </p>
          <h1 className="mt-4 mb-6">
            {content.hero_title}
          </h1>
          <p className="text-lg text-[var(--text-primary)] mb-10 max-w-[60ch] mx-auto leading-relaxed">
            {content.hero_subtitle}
          </p>
          <div className="flex flex-col items-center gap-4">
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/koty"
                className="btn-primary px-8 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              >
                {content.hero_cta_primary_label}
              </Link>
              <CatRandomizerButton label={content.hero_cta_randomize_label} />
            </div>
            <Link href="/wesprzyj-nas" className="link-accent text-sm">
              {content.hero_cta_support_label}
            </Link>
          </div>
        </div>
      </section>

      {/* ── Featured Cats ──
          Swiss separates sections with a 1px rule rather than floating
          everything in cards. Section head lays out as an asymmetric
          baseline-aligned pair (heading left, nav link right). */}
      <section className="section">
        <div className="flex items-end justify-between mb-10 border-b border-[var(--border-subtle)] pb-4">
          <h2>{content.featured_cats_heading}</h2>
          <Link href="/koty" className="link-accent text-sm">
            Wszystkie koty →
          </Link>
        </div>
        {featuredCats.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCats.map((cat) => (
              <CatCard key={cat.id} cat={cat} />
            ))}
          </div>
        )}
      </section>

      {/* ── Latest News ── */}
      {articles.length > 0 && (
        <section className="section">
          <div className="flex items-end justify-between mb-10 border-b border-[var(--border-subtle)] pb-4">
            <h2>{content.news_heading}</h2>
            <Link href="/aktualnosci" className="link-accent text-sm">
              Wszystkie aktualności →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article) => (
              <NewsCard key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}

      {/* ── Stats Banner ──
          Numbers get tabular figures and the full swiss display scale.
          Warm interactive surface keeps the paper identity intact. */}
      <section
        className="border-y border-[var(--border-subtle)] py-16 px-4"
        style={{ backgroundColor: "var(--surface-1)" }}
      >
        <div
          className={`max-w-4xl mx-auto grid gap-10 text-center ${
            yearsActive ? "grid-cols-3" : "grid-cols-2"
          }`}
        >
          <Stat value={String(stats.available)}         label={content.stats_available_label} />
          <Stat value={`${stats.adopted}+`}             label={content.stats_adopted_label} />
          {yearsActive && <Stat value={`${yearsActive}+`} label={content.stats_years_label} />}
        </div>
      </section>

      {/* ── Forever Home (always last) ── */}
      <section className="section">
        <div className="flex items-end justify-between gap-4 mb-10 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2>{content.forever_home_heading}</h2>
            <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">{content.forever_home_subtitle}</p>
          </div>
          <Link href="/koty-w-domach-stalych" className="link-accent text-sm shrink-0">
            Wszystkie zdjęcia →
          </Link>
        </div>
        <ForeverHomeStrip photos={foreverHomePhotos} />
      </section>
    </>
  );
}

/**
 * Stat tile. Values are display-serif + tabular-nums so numeric columns
 * line up perceptually. Label uses the swiss eyebrow treatment.
 */
function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div
        className="font-display text-5xl tabular-nums"
        style={{ color: "var(--accent)", letterSpacing: "var(--tracking-display, -0.035em)" }}
      >
        {value}
      </div>
      <div className="eyebrow mt-2">{label}</div>
    </div>
  );
}
