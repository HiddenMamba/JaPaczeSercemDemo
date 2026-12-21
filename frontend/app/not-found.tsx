import Image from "next/image";
import { assetUrl, getSiteSettings } from "@/lib/directus";

export default async function NotFound() {
  const siteSettings = await getSiteSettings();
  const notFoundImage = siteSettings.not_found_image;

  return (
    <div className="section text-center">
      {notFoundImage && (
        <div className="mx-auto mb-8 relative h-40 w-40 overflow-hidden rounded-[var(--radius-full)] bg-[var(--interactive)]">
          <Image
            src={assetUrl(notFoundImage.id)}
            alt=""
            fill
            className="object-cover"
            sizes="160px"
            priority
          />
        </div>
      )}
      {/* Status folio: swiss editorial uses tabular figures for folios so
          the "404" numerals align perceptually with other numeric indexes
          site-wide. Tracking tightened from 0.2em to 0.08em. */}
      <p className="eyebrow mb-3 tabular-nums">404</p>
      <h1 className="mb-3">Strona nie istnieje</h1>
      <p className="text-[var(--text-muted)] mb-8 max-w-prose mx-auto">
        Strona, której szukasz, nie istnieje lub została przeniesiona.
      </p>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/"
        className="btn-primary inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
      >
        Wróć na stronę główną
      </a>
    </div>
  );
}
