export const dynamic = "force-dynamic";
import Link from "next/link";
import { getCats, getArticles, getForeverHomePhotos, getHomepageStats, getSiteSettings } from "@/lib/directus";
import { CatCard } from "@/components/CatCard";
import { NewsCard } from "@/components/NewsCard";
import { CatRandomizerButton } from "@/components/CatRandomizer";
import { ForeverHomeStrip } from "@/components/ForeverHomeStrip";

export default async function HomePage() {
  const [cats, articles, siteSettings, foreverHomePhotos] = await Promise.all([
    getCats({ status: "available" }),
    getArticles(3),
    getSiteSettings(),
    getForeverHomePhotos(12),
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
      {/* ── Hero ── */}
      <section className="relative py-24 px-4 sm:px-6 lg:px-8">
        <div className="relative max-w-3xl mx-auto text-center">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-gray-500">
            Fundacja adopcyjna
          </p>
          <h1 className="font-serif text-5xl md:text-6xl tracking-tight mt-4 mb-6">
            Daj kotu dom na zawsze.
          </h1>
          <p className="text-lg text-gray-600 mb-10 max-w-xl mx-auto leading-relaxed">
            Przeglądaj nasze koty szukające kochających rodzin i otwórz swoje serce.
            Każdy z nich ma własną historię — poznaj ją.
          </p>
          <div className="flex flex-col items-center gap-4">
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/koty" className="btn-primary px-8 py-3">
                Poznaj nasze koty
              </Link>
              <CatRandomizerButton label="Pokaż mi losowego kota" />
            </div>
            <Link href="/wesprzyj-nas" className="link-accent text-sm">
              lub zobacz, jak możesz nas wesprzeć →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Featured Cats ── */}
      <section className="section">
        <div className="flex items-end justify-between mb-10 border-b border-black/10 pb-4">
          <h2 className="font-serif text-3xl">Wyróżnione koty</h2>
          <Link href="/koty" className="link-accent text-sm">
            Wszystkie koty →
          </Link>
        </div>
        {featuredCats.length === 0 ? (
          <p className="text-gray-500 text-center py-12">Brak kotów w tej chwili. Sprawdź wkrótce.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCats.map((cat) => (
              <CatCard key={cat.id} cat={cat} />
            ))}
          </div>
        )}
      </section>

      {/* ── Stats Banner ── */}
      <section
        className="border-y py-16 px-4"
        style={{
          backgroundColor: "var(--ps-primary-soft, #fbf5ee)",
          borderColor: "color-mix(in srgb, var(--ps-text, #2b241f) 8%, transparent)",
        }}
      >
        <div className={`max-w-4xl mx-auto grid gap-10 text-center ${yearsActive ? "grid-cols-3" : "grid-cols-2"}`}>
          <Stat value={String(stats.available)}         label="Kotów szuka domu" />
          <Stat value={`${stats.adopted}+`}             label="Kotów znalazło dom" />
          {yearsActive && <Stat value={`${yearsActive}+`} label="Lat działalności" />}
        </div>
      </section>

      <section className="section">
        <div className="flex items-end justify-between gap-4 mb-10 border-b border-black/10 pb-4">
          <div>
            <h2 className="font-serif text-3xl">Koty w domach stałych</h2>
            <p className="text-sm text-gray-500 mt-1">
              Najnowsze zdjęcia naszych podopiecznych, które już są u siebie.
            </p>
          </div>
          <Link href="/koty-w-domach-stalych" className="link-accent text-sm shrink-0">
            Wszystkie zdjęcia →
          </Link>
        </div>
        <ForeverHomeStrip photos={foreverHomePhotos} />
      </section>

      {/* ── Latest News ── */}
      {articles.length > 0 && (
        <section className="section">
          <div className="flex items-end justify-between mb-10 border-b border-black/10 pb-4">
            <h2 className="font-serif text-3xl">Ostatnie aktualności</h2>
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
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-serif text-5xl" style={{ color: "var(--ps-primary)" }}>
        {value}
      </div>
      <div className="text-gray-600 mt-2 text-sm uppercase tracking-wider">{label}</div>
    </div>
  );
}
