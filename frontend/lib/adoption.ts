/** Call to action leading from a cat to the pre-adoption survey. */
export const ADOPTION_CTA_LABEL = "Wypełnij ankietę przedadopcyjną";

export function adoptionHref(catSlug: string): string {
  return `/adoptuj?cat=${catSlug}`;
}
