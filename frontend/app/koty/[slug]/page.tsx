import { notFound } from "next/navigation";
import Link from "next/link";
import { getCats, getCat } from "@/lib/directus";
import { CatPhotoGallery } from "@/components/CatPhotoGallery";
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
    <div className="section max-w-4xl mx-auto">
      <Link href={origin.href} className="link-accent text-sm mb-6 inline-block">
        ← {origin.label}
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <CatPhotoGallery photos={cat.photos} name={cat.name} />

        {/* Info */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <h1 className="text-4xl">{cat.name}</h1>
            <span className={`badge-${cat.status}`}>{STATUS_LABELS[cat.status]}</span>
          </div>

          <p className="text-xs uppercase tracking-wider text-[var(--text-muted)] mb-6">
            {CATEGORY_LABELS[cat.category]} · {GENDER_LABELS[cat.gender]}
            {cat.date_of_birth && (
              <> · {cat.age_years > 0 ? `${cat.age_years} l. ` : ""}{cat.age_months} mies.</>
            )}
          </p>

          {cat.traits.length > 0 && (
            <div className="mb-6">
              <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">Cechy szczególne</p>
              <div className="flex flex-wrap gap-1.5">
                {cat.traits.map((trait) => (
                  <span
                    key={trait.id}
                    className="badge"
                    style={{ backgroundColor: "var(--ps-primary-muted)", color: "var(--ps-primary-text)" }}
                  >
                    {trait.icon} {trait.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="text-[var(--text-primary)] leading-relaxed mb-4">{cat.description}</p>

          {cat.story && (
            <blockquote
              className="border-l-2 pl-4 italic text-[var(--text-primary)] text-sm leading-relaxed my-6"
              style={{ borderColor: "var(--ps-primary)" }}
            >
              {cat.story}
            </blockquote>
          )}

          {isAdoptable(cat.status) && (
            <Link href={adoptionHref(cat.slug)} className="btn-primary w-full justify-center py-3 text-base">
              {ADOPTION_CTA_LABEL}
            </Link>
          )}
        </div>
      </div>

      {cat.status === "adopted" && cat.forever_home_photos.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 border-b border-[var(--border-subtle)] pb-4">
            <h2 className="text-2xl">Zdjęcia z domu stałego</h2>
            <p className="text-[var(--text-muted)] mt-2">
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
