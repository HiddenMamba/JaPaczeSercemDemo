/** Builds a `mailto:` link. Without `to`, the visitor picks the recipient. */
export function buildMailto({ to, subject, body }: { to?: string | null; subject?: string; body?: string }): string {
  const query = Object.entries({ subject, body })
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(value!)}`)
    .join("&");
  return `mailto:${to ?? ""}${query ? `?${query}` : ""}`;
}

/** Builds a `tel:` link from a number typed the human way, e.g. "+48 123-456-789". */
export function buildTel(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
