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
      <h1>{page?.title ?? "Wesprzyj nas"}</h1>

      {page?.content && (
        <div
          className="prose-content mt-4 mb-12 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      )}

      {methods.length > 0 && (
        <ul className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
          {methods.map((method) => (
            <li key={method.id} className="py-8">
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <h2 className="text-2xl">{method.title}</h2>
                {method.icon && <span className="eyebrow">{method.icon}</span>}
              </div>
              {method.description && (
                <div
                  className="prose-content text-[var(--text-primary)] text-sm mb-4"
                  dangerouslySetInnerHTML={{ __html: method.description }}
                />
              )}
              {method.url && (
                <a
                  href={method.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary inline-flex py-2 px-5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {method.button_label || "Przejdź →"}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
