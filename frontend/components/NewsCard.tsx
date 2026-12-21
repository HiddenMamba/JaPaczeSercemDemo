import Image from "next/image";
import Link from "next/link";
import { assetUrl } from "@/lib/directus";
import type { NewsArticleResolved } from "@/lib/types";

interface Props {
  article: NewsArticleResolved;
}

export function NewsCard({ article }: Props) {
  const publishedDate = new Intl.DateTimeFormat("pl-PL", {
    day: "numeric", month: "short", year: "numeric",
  }).format(new Date(article.published_at));

  return (
    <Link
      href={`/aktualnosci/${article.slug}`}
      className="card flex flex-col group"
      aria-label={`Aktualność: ${article.title}, ${publishedDate}`}
    >
      <div className="aspect-video relative bg-[var(--interactive)] overflow-hidden">
        {article.cover_image && (
          <Image
            src={assetUrl(article.cover_image.id)}
            alt=""
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        )}
      </div>
      <div className="p-5 flex flex-col flex-1">
        <p className="eyebrow mb-3 tabular-nums">
          <time dateTime={new Date(article.published_at).toISOString()}>{publishedDate}</time>
        </p>
        <h3 className="text-xl leading-snug mb-2 line-clamp-2 transition-colors motion-reduce:transition-none group-hover:text-[var(--accent)]">
          {article.title}
        </h3>
        {article.excerpt && (
          <p className="text-sm text-[var(--text-muted)] line-clamp-3 flex-1 max-w-prose">{article.excerpt}</p>
        )}
        <span className="link-accent text-sm mt-4 inline-block">Czytaj więcej →</span>
      </div>
    </Link>
  );
}
