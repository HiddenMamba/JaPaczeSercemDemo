export const dynamic = "force-dynamic";
import Link from "next/link";
import { getCats, getAllTraits, getPage } from "@/lib/directus";
import { CatBrowser } from "@/components/CatBrowser";
import { ADOPTION_BROWSE_STATUSES } from "@/lib/cat-status";

export const metadata = { title: "Adoptuj kota" };

export default async function KotyPage() {
  const [cats, traits, page] = await Promise.all([
    getCats({ statuses: ADOPTION_BROWSE_STATUSES }),
    getAllTraits(),
    getPage("adopcja-kotow"),
  ]);

  return (
    <div className="section">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-6">
        <div className="max-w-[65ch]">
          <h1>{page?.title ?? "Adoptuj kota"}</h1>
          {page?.content && (
            <div
              className="prose-content mt-3 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: page.content }}
            />
          )}
        </div>
        <Link href="/koty-za-teczowym-mostem" className="link-accent text-sm">
          Za tęczowym mostem →
        </Link>
      </div>
      <CatBrowser cats={cats} traits={traits} />
    </div>
  );
}
