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
      <h1 className="text-4xl mb-3">Partnerzy</h1>
      <p className="text-[var(--text-muted)] mb-10">Organizacje i firmy, które wspierają naszą misję.</p>

      {page?.content && (
        <div
          className="prose-content mb-12"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      )}

      {partners.length === 0 ? (
        <div className="rounded-2xl p-10 text-center text-[var(--text-muted)]" style={{ backgroundColor: "var(--ps-primary-soft)" }}>
          <p>Informacje o partnerach zostaną wkrótce dodane.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {partners.map((partner) => (
            <div key={partner.id} className="card p-6 flex flex-col items-center text-center">
              {partner.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${DIRECTUS_URL}/assets/${partner.logo.id}`}
                  alt={partner.name}
                  className="h-16 w-auto object-contain mb-4"
                />
              )}

              <h3 className="text-lg mb-2">{partner.name}</h3>

              {partner.description && (
                <p className="text-[var(--text-muted)] text-sm mb-4 flex-1">{partner.description}</p>
              )}

              {partner.url && (
                <a
                  href={partner.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary text-sm py-2 px-4 mt-auto"
                >
                  Odwiedź stronę →
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
