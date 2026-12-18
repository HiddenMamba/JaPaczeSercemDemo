export const dynamic = "force-dynamic";
import Link from "next/link";
import { getCats, getAllTraits } from "@/lib/directus";
import { CatBrowser } from "@/components/CatBrowser";
import { ADOPTION_BROWSE_STATUSES } from "@/lib/cat-status";

export const metadata = { title: "Adoptuj kota" };

export default async function KotyPage() {
  const [cats, traits] = await Promise.all([
    getCats({ statuses: ADOPTION_BROWSE_STATUSES }),
    getAllTraits(),
  ]);

  return (
    <div className="section">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-semibold text-gray-900 mb-2">Adoptuj kota</h1>
          <p className="text-gray-500 max-w-2xl">
            Wszystkie nasze koty są zaszczepione, wykastrowane i gotowe do znalezienia domu.
          </p>
        </div>
        <Link href="/koty-za-teczowym-mostem" className="link-accent text-sm">
          Za tęczowym mostem →
        </Link>
      </div>
      <CatBrowser cats={cats} traits={traits} />
    </div>
  );
}
