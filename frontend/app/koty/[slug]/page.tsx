import { notFound } from "next/navigation";
import Link from "next/link";
import { getCats, getCat } from "@/lib/directus";
import { CatPhotoGallery } from "@/components/CatPhotoGallery";
import { BackLink } from "@/components/BackLink";
import { CATEGORY_LABELS } from "@/lib/cat-category";
import { GENDER_LABELS } from "@/lib/cat-gender";
import { ADOPTION_CTA_LABEL, adoptionHref } from "@/lib/adoption";
import { STATUS_LABELS, isAdoptable, getCatListOrigin } from "@/lib/cat-status";

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const cats = await getCats();
    return cats.map((cat) => ({ slug: cat.slug }));
  } catch {
    return [];
  }
}

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const cat = await getCat(slug);
  return { title: cat?.name ?? "Kot" };
}

export default async function CatPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { from } = await searchParams;
  const cat = await getCat(slug);
  if (!cat) notFound();

  // Back link target: honour explicit `?from=<list-path>` if the listing
  // component attached one; otherwise fall back to status-based routing.
  // The helper whitelists `from`, so this can't be used as open-redirect.
  const origin = getCatListOrigin(cat.status, from);

  return (
    <div className="section-reading">
      <BackLink href={origin.href}>{origin.label}</BackLink>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <CatPhotoGallery photos={cat.photos} name={cat.name} />

        {/* Info */}
        <div>
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <h1>{cat.name}</h1>
            <span className={`badge-${cat.status}`}>{STATUS_LABELS[cat.status]}</span>
          </div>

          <p className="eyebrow mb-6 tabular-nums">
            {CATEGORY_LABELS[cat.category]} · {GENDER_LABELS[cat.gender]}
            {cat.date_of_birth && (
              <> · {cat.age_years > 0 ? `${cat.age_years} l. ` : ""}{cat.age_months} mies.</>
            )}
          </p>

          {cat.traits.length > 0 && (
            <div className="mb-6">
              <p className="eyebrow mb-2">Cechy szczególne</p>
              <div className="flex flex-wrap gap-1.5">
                {cat.traits.map((trait) => (
                  <span
                    key={trait.id}
                    className="badge bg-[var(--interactive)] text-[var(--text-primary)]"
                  >
                    {trait.icon} {trait.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="text-[var(--text-primary)] leading-relaxed mb-4 max-w-[65ch]">{cat.description}</p>

          {cat.story && (
            <blockquote className="border-l-2 border-[var(--accent)] pl-4 italic text-[var(--text-primary)] text-sm leading-relaxed my-6 max-w-[65ch]">
              {cat.story}
            </blockquote>
          )}

          {isAdoptable(cat.status) && (
            <Link
              href={adoptionHref(cat.slug)}
              className="btn-primary w-full justify-center py-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {ADOPTION_CTA_LABEL}
            </Link>
          )}
        </div>
      </div>

      {cat.status === "adopted" && cat.forever_home_photos.length > 0 && (
        <section className="mt-16" aria-labelledby="forever-photos">
          <div className="mb-6 border-b border-[var(--border-subtle)] pb-4">
            <h2 id="forever-photos" className="text-2xl">Zdjęcia z domu stałego</h2>
            <p className="text-[var(--text-muted)] mt-2 max-w-prose">
              Zobacz, jak {cat.name} odnalazł się już w swoim nowym domu.
            </p>
          </div>

          <CatPhotoGallery
            photos={cat.forever_home_photos.map((item) => item.photo)}
            name={`${cat.name} w domu stałym`}
          />
        </section>
      )}
    </div>
  );
}
