import Link from "next/link";

/**
 * Quiet breadcrumb-style "back to X" link used at the top of article and
 * sub-grid pages (`/aktualnosci/[slug]`, `/koty-za-teczowym-mostem`,
 * `/koty-w-domach-stalych`, …).
 *
 * Deliberately NOT a `btn-secondary` — a boxed CTA at the top of a page
 * competes with the H1 for attention and reads as a forward action.
 * Instead: uppercase micro-type in muted ink with a leading arrow, so the
 * page title owns the stage and the back affordance stays a utility.
 *
 * Follows the same focus-visible + motion-reduce contract as every other
 * interactive in the Swiss-editorial system.
 */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <nav aria-label="Ścieżka nawigacji" className="mb-10">
      <Link
        href={href}
        className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[var(--text-muted)] transition-colors motion-reduce:transition-none hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        style={{ letterSpacing: "0.12em" }}
      >
        <span aria-hidden="true">←</span>
        {children}
      </Link>
    </nav>
  );
}
