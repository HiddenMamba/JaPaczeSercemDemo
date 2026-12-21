import { notFound } from "next/navigation";
import Image from "next/image";
import { getArticles, getArticle, assetUrl } from "@/lib/directus";
import { BackLink } from "@/components/BackLink";

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const articles = await getArticles(100);
    return articles.map((a) => ({ slug: a.slug }));
  } catch {
    return [];
  }
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const article = await getArticle(slug);
  return { title: article?.title ?? "Aktualność" };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();

  const publishedDate = new Intl.DateTimeFormat("pl-PL", {
    day: "numeric", month: "long", year: "numeric",
  }).format(new Date(article.published_at));

  return (
    <article className="section-reading">
      <BackLink href="/aktualnosci">Wszystkie aktualności</BackLink>

      {article.cover_image && (
        <div className="aspect-video relative bg-[var(--interactive)] rounded-[var(--radius-xl)] overflow-hidden mb-8 border border-[var(--border-subtle)]">
          <Image
            src={assetUrl(article.cover_image.id)}
            alt=""
            fill
            className="object-cover"
            priority
          />
        </div>
      )}

      <header className="mb-10">
        <p className="eyebrow mb-3 tabular-nums">
          Opublikowano{" "}
          <time dateTime={new Date(article.published_at).toISOString()}>{publishedDate}</time>
        </p>
        <h1>{article.title}</h1>
      </header>

      <div
        className="prose-content"
        dangerouslySetInnerHTML={{ __html: article.body }}
      />
    </article>
  );
}
