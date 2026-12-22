import { getPage, getSiteSettings, getSocialLinks } from "@/lib/directus";
import { ContactMethods } from "@/components/ContactMethods";
import { SocialIcon, platformLabel } from "@/components/SocialIcon";

export const metadata = { title: "Kontakt" };
export const dynamic = "force-dynamic";

export default async function KontaktPage() {
  const [page, siteSettings, socialLinks] = await Promise.all([
    getPage("contact"),
    getSiteSettings(),
    getSocialLinks(),
  ]);

  return (
    <div className="section-reading">
      <h1>{page?.title ?? "Kontakt"}</h1>

      {page?.content && (
        <div
          className="prose-content mt-3 mb-10 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      )}

      {(siteSettings.contact_phone || siteSettings.contact_email) && (
        <section className="mt-10 mb-16" aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="sr-only">Skontaktuj się z nami</h2>
          <ContactMethods phone={siteSettings.contact_phone} email={siteSettings.contact_email} />
        </section>
      )}

      {/* Social links */}
      {socialLinks.length > 0 && (
        <section className="mb-12" aria-labelledby="social-heading">
          <h2 id="social-heading" className="eyebrow mb-4">Znajdź nas w sieci</h2>
          <ul className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {socialLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 py-4 group transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 hover:text-[var(--accent)]"
                  aria-label={`${platformLabel(link.platform)} — otwiera w nowej karcie`}
                >
                  <SocialIcon
                    platform={link.platform}
                    size={22}
                    className="text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors motion-reduce:transition-none shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors motion-reduce:transition-none">
                      {platformLabel(link.platform)}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {link.url.replace(/^https?:\/\//, "")}
                    </p>
                  </div>
                  <span aria-hidden="true" className="text-sm text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors motion-reduce:transition-none">→</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
