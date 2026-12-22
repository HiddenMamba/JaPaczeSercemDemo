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
    <div className="section max-w-2xl mx-auto">
      <h1>{page?.title ?? "Kontakt"}</h1>

      {page?.content && (
        <div
          className="prose-content mt-3 mb-10 text-[var(--text-muted)] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      )}

      {(siteSettings.contact_phone || siteSettings.contact_email) && (
        <div className="mb-12">
          <h2 className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)] mb-4">Skontaktuj się z nami</h2>
          <ContactMethods phone={siteSettings.contact_phone} email={siteSettings.contact_email} />
        </div>
      )}

      {/* Social links */}
      {socialLinks.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)] mb-4">Znajdź nas w sieci</h2>
          <ul className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {socialLinks.map((link) => (
              <li key={link.id}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 py-4 group"
                >
                  <SocialIcon
                    platform={link.platform}
                    size={22}
                    className="text-[var(--text-muted)] group-hover:text-[color:var(--ps-primary)] transition shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[var(--text-primary)] group-hover:text-[color:var(--ps-primary)] transition">
                      {platformLabel(link.platform)}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {link.url.replace(/^https?:\/\//, "")}
                    </p>
                  </div>
                  <span className="text-sm text-[var(--text-muted)] group-hover:text-[color:var(--ps-primary)] transition">→</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
