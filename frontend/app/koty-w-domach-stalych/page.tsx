import Link from "next/link";
import { getCats, getForeverHomePhotos } from "@/lib/directus";
import { CatGridWithSearch } from "@/components/CatGridWithSearch";
import { ForeverHomeStrip } from "@/components/ForeverHomeStrip";

export const dynamic = "force-dynamic";

export const metadata = { title: "Koty w domach stałych" };

export default async function ForeverHomePage() {
  const [cats, foreverHomePhotos] = await Promise.all([
    getCats({ status: "adopted", sort: "name" }),
    getForeverHomePhotos(-1),
  ]);

  // Pre-compute "W rodzinie od YYYY" server-side — Client Components can't
  // receive functions as props.
  const captions: Record<string, string | null> = {};
  for (const cat of cats) {
    const dateString = cat.date_joined ?? cat.date_of_birth;
    const year = dateString ? new Date(dateString).getFullYear() : null;
    captions[cat.id] = year && Number.isFinite(year) ? `W rodzinie od ${year}` : null;
  }

  return (
    <section className="section">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Galeria</p>
          <h1 className="mt-1">Koty w domach stałych</h1>
          <p className="mt-3 max-w-prose text-[var(--text-primary)] leading-relaxed">
            Nasi podopieczni, którzy znaleźli już swoje miejsce na zawsze. Kliknij w zdjęcie,
            aby poznać ich historię.
          </p>
        </div>
        <Link
          href="/koty"
          className="btn-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
        >
          Wróć do adopcji
        </Link>
      </div>

      <CatGridWithSearch
        cats={cats}
        captions={captions}
        countSuffix="w swoich domach"
        emptyLabel="Brak kotów w tej galerii."
      />

      {foreverHomePhotos.length > 0 && (
        <section className="mt-20" aria-labelledby="forever-home-photos">
          <div className="mb-6 border-b border-[var(--border-subtle)] pb-4">
            <h2 id="forever-home-photos">Zdjęcia z nowych domów</h2>
            <p className="mt-2 text-sm text-[var(--text-muted)] max-w-prose">
              Zdjęcia nadesłane przez rodziny adopcyjne.
            </p>
          </div>
          <ForeverHomeStrip photos={foreverHomePhotos} />
        </section>
      )}
    </section>
  );
}
