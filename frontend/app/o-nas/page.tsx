import { getPage, getDocuments } from "@/lib/directus";
import { DocumentList } from "@/components/DocumentList";

export const metadata = { title: "O nas" };
export const dynamic = "force-dynamic";

export default async function ONasPage() {
  const [page, documents] = await Promise.all([
    getPage("about"),
    getDocuments(),
  ]);

  return (
    <div className="section max-w-4xl mx-auto">
      <h1 className="mb-8">
        {page?.title ?? "O nas"}
      </h1>
      {page?.content && (
        <div
          className="prose-content mb-14"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      )}

      {documents.length > 0 && (
        <section aria-labelledby="documents-heading">
          <h2 id="documents-heading" className="text-2xl mb-2">Dokumenty i raporty</h2>
          <p className="text-[var(--text-muted)] mb-6 max-w-prose">
            Pobierz nasze raporty finansowe, formularze adopcyjne i inne dokumenty.
          </p>
          <DocumentList documents={documents} />
        </section>
      )}
    </div>
  );
}
