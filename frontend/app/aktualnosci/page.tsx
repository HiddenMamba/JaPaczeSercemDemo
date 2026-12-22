export const dynamic = "force-dynamic";
import { getArticles, getPage } from "@/lib/directus";
import { NewsCard } from "@/components/NewsCard";

export const metadata = { title: "Aktualności" };

export default async function AktualnosciPage() {
  const [articles, page] = await Promise.all([
    getArticles(50),
    getPage("aktualnosci"),
  ]);

  return (
    <div className="section">
      <div className="mb-10 border-b border-[var(--border-subtle)] pb-6">
        <h1>{page?.title ?? "Aktualności"}</h1>
        {page?.content && (
          <div
            className="prose-content mt-3 max-w-2xl text-[var(--text-muted)] leading-relaxed"
            dangerouslySetInnerHTML={{ __html: page.content }}
          />
        )}
      </div>
      {articles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => (
            <NewsCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}
