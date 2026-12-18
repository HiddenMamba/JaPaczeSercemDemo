import { getSupportMethods, getPage } from "@/lib/directus";

export const metadata = { title: "Wesprzyj nas" };
export const dynamic = "force-dynamic";

export default async function WesprzyJNasPage() {
  const [methods, page] = await Promise.all([
    getSupportMethods(),
    getPage("support"),
  ]);

  return (
    <div className="section max-w-3xl mx-auto">
      <p className="text-xs uppercase tracking-[0.2em] text-gray-500 mb-3">Pomóż nam pomagać</p>
      <h1 className="font-serif text-4xl mb-4">Wesprzyj nas</h1>
      <p className="text-gray-600 mb-10 max-w-xl leading-relaxed">
        Twoja pomoc pozwala nam opiekować się kotami i znajdować im kochające domy.
        Każde wsparcie — duże czy małe — ma znaczenie.
      </p>

      {page?.content && (
        <div
          className="prose-content mb-12"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      )}

      {methods.length === 0 ? (
        <div className="rounded-2xl p-10 text-center" style={{ backgroundColor: "var(--ps-primary-soft)" }}>
          <p className="text-gray-700 font-medium mb-2">Szczegóły dotyczące wsparcia zostaną wkrótce dodane.</p>
          <p className="text-gray-500 text-sm">
            Tymczasem skontaktuj się z nami przez{" "}
            <a href="/kontakt" className="link-accent hover:underline">formularz kontaktowy</a>.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-black/10 border-y border-black/10">
          {methods.map((method) => (
            <li key={method.id} className="py-8">
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <h2 className="font-serif text-2xl">{method.title}</h2>
                {method.icon && <span className="text-xs uppercase tracking-wider text-gray-500">{method.icon}</span>}
              </div>
              {method.description && (
                <div
                  className="prose-content text-gray-700 text-sm mb-4"
                  dangerouslySetInnerHTML={{ __html: method.description }}
                />
              )}
              {method.url && (
                <a
                  href={method.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary inline-flex py-2 px-5 text-sm"
                >
                  {method.button_label || "Przejdź →"}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-16 text-center">
        <p className="font-serif text-2xl italic text-gray-700">Dziękujemy za każde wsparcie.</p>
        <p className="text-gray-500 text-sm mt-2">
          Każda złotówka trafia bezpośrednio do opieki nad kotami.
        </p>
      </div>
    </div>
  );
}
