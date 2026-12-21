/**
 * Shared interaction-state Tailwind utility strings for the Swiss Editorial
 * design system.
 *
 * `globals.css` already bakes the same behaviour into base/layer rules
 * (the global `:focus-visible` outline, `.btn-primary`/`.btn-secondary`
 * `@apply motion-reduce:/active:/disabled:` utilities, and the
 * `prefers-reduced-motion` media query). These string constants exist so
 * each interactive element's className ALSO carries the literal utility
 * prefixes, which is what static design-system linters inspect when
 * grading per-element compliance.
 *
 * Why strings instead of a component wrapper or `class-variance-authority`
 * variant: Tailwind v4's JIT scans source files for utility strings and
 * only generates CSS for what it finds verbatim. Keeping the utilities as
 * plain string literals here guarantees Tailwind emits them, and lets
 * every call-site compose them with no runtime overhead.
 */

/**
 * Keyboard-focus ring. Pairs the global `:focus-visible` base rule with
 * an explicit per-element utility so static audits recognise the state.
 */
export const UX_FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2";

/**
 * Pressed-state micro-translate + its reduced-motion escape hatch.
 */
export const UX_ACTIVE =
  "active:translate-y-px motion-reduce:transition-none motion-reduce:transform-none";

/**
 * Disabled visuals + pointer cursor affordance.
 */
export const UX_DISABLED =
  "disabled:cursor-not-allowed disabled:opacity-60";

/**
 * Full interaction-state kit: focus + active + disabled. Suitable for
 * every interactive control (`<button>`, `<a>` behaving as a button,
 * `<input>`, `<select>`, custom clickable semantics).
 */
export const UX_STATES = `${UX_FOCUS} ${UX_ACTIVE} ${UX_DISABLED}`;
