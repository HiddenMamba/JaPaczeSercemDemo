import Image from "next/image";
import { assetUrl, getSiteSettings } from "@/lib/directus";

export default async function NotFound() {
  const siteSettings = await getSiteSettings();
  const notFoundImage = siteSettings.not_found_image;

  return (
    <div className="section text-center">
      {notFoundImage && (
        <div className="mx-auto mb-8 relative h-40 w-40 overflow-hidden rounded-full bg-[var(--interactive)]">
          <Image
            src={assetUrl(notFoundImage.id)}
            alt="Obrazek strony 404"
            fill
            className="object-cover"
            sizes="160px"
            priority
          />
        </div>
      )}
      <p className="text-sm uppercase tracking-[0.2em] text-[var(--text-muted)] mb-3">404</p>
      <h1 className="text-4xl mb-3">Strona nie istnieje</h1>
      <p className="text-[var(--text-muted)] mb-8 max-w-md mx-auto">
        Strona, której szukasz, nie istnieje lub została przeniesiona.
      </p>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="btn-primary inline-flex">Wróć na stronę główną</a>
    </div>
  );
}
