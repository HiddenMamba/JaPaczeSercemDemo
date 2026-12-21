import Link from "next/link";
import { getCats } from "@/lib/directus";
import { CatGridWithSearch } from "@/components/CatGridWithSearch";

export const dynamic = "force-dynamic";

export const metadata = { title: "Za tęczowym mostem" };

export default async function RainbowBridgePage() {
  const cats = await getCats({ status: "rainbow", sort: "name" });

  // Pre-compute captions on the server — passing functions to a Client
  // Component is a RSC boundary violation.
  const captions: Record<string, string | null> = {};
  for (const cat of cats) {
    const year = cat.date_of_birth ? new Date(cat.date_of_birth).getFullYear() : null;
    captions[cat.id] = year ? `${year} —` : null;
  }

  return (
    <section className="section">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">In memoriam</p>
          <h1 className="mt-1">Za tęczowym mostem</h1>
          <p className="mt-3 max-w-prose text-[var(--text-primary)] leading-relaxed">
            Koty, które na zawsze zostaną w naszych sercach. Dziękujemy im za każdą chwilę,
            którą dane nam było spędzić razem. Kliknij w zdjęcie, aby poznać ich historię.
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
        countSuffix="w naszej pamięci"
        emptyLabel="Nie ma jeszcze kotów za tęczowym mostem."
      />
    </section>
  );
}
