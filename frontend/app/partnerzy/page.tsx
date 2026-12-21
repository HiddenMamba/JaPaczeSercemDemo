import { getPartners, getPage } from "@/lib/directus";

export const metadata = { title: "Partnerzy" };
export const dynamic = "force-dynamic";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_DIRECTUS_URL ?? "https://ja-pacze-sercem-cms.onrender.com";

export default async function PartnerzyPage() {
  const [partners, page] = await Promise.all([
    getPartners(),
    getPage("partners"),
  ]);

  return (
    <div className="section max-w-4xl mx-auto">
      <h1 className="mb-3">Partnerzy</h1>
      <p className="text-[var(--text-muted)] mb-10 max-w-prose">
        Organizacje i firmy, które wspierają naszą misję.
      </p>

      {page?.content && (
        <div
          className="prose-content mb-12"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      )}

      {partners.length === 0 ? (
        <div
          role="status"
          className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-10 text-center text-[var(--text-muted)] max-w-prose mx-auto"
        >
          <p>Informacje o partnerach zostaną wkrótce dodane.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {partners.map((partner) => (
            <article key={partner.id} className="card p-6 flex flex-col items-center text-center">
              {partner.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${DIRECTUS_URL}/assets/${partner.logo.id}`}
                  alt={`Logo ${partner.name}`}
                  className="h-16 w-auto object-contain mb-4"
                />
              )}

              <h3 className="text-lg mb-2">{partner.name}</h3>

              {partner.description && (
                <p className="text-[var(--text-muted)] text-sm mb-4 flex-1 max-w-prose">{partner.description}</p>
              )}

              {partner.url && (
                <a
                  href={partner.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary text-sm py-2 px-4 mt-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Odwiedź stronę →
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
