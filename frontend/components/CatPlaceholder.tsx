/**
 * Consistent fallback artwork used wherever a cat has no primary photo
 * (card grids, slideout, profile header) and for the site logo when
 * `site_settings.logo` is unset. One source of truth so adding a new grid
 * never re-invents the "missing image" look.
 *
 * The SVG lives at /public/cat-placeholder.svg and uses `currentColor`, so
 * callers control tint + size via plain CSS — no prop drilling needed.
 */

interface Props {
  /** Extra classes the caller wants merged in (sizing, colour, etc.). */
  className?: string;
  /** Rendered inside a <span role="img"> so a11y labels pick it up. */
  label?: string;
}

export function CatPlaceholder({ className = "", label = "Brak zdjęcia" }: Props) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex items-center justify-center ${className}`}
    >
      {/*
        Using a plain <img> (not next/image) because the asset is a tiny
        static SVG — next/image's optimiser would wrap it in <picture> and
        inject a real-pixel bitmap on hover, which isn't worth the cost for
        a decorative line-art placeholder.
      */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/cat-placeholder.svg"
        alt=""
        aria-hidden="true"
        className="w-3/5 h-3/5 max-w-[120px] opacity-40"
      />
    </span>
  );
}
