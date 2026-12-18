import { getPage, getSiteSettings, getSocialLinks } from "@/lib/directus";
import { ContactForm } from "@/components/ContactForm";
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
      <h1 className="font-serif text-4xl mb-3">
        {page?.title ?? "Kontakt"}
      </h1>
      <p className="text-gray-500 mb-10">Masz pytanie lub chcesz adoptować? Odezwij się.</p>

      {page?.content && (
        <div
          className="prose-content mb-10"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      )}

      {/* Social links */}
      {socialLinks.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xs uppercase tracking-[0.2em] text-gray-500 mb-4">Znajdź nas w sieci</h2>
          <ul className="divide-y divide-black/10 border-y border-black/10">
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
                    className="text-gray-500 group-hover:text-[color:var(--ps-primary)] transition shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 group-hover:text-[color:var(--ps-primary)] transition">
                      {platformLabel(link.platform)}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {link.url.replace(/^https?:\/\//, "")}
                    </p>
                  </div>
                  <span className="text-sm text-gray-400 group-hover:text-[color:var(--ps-primary)] transition">→</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Contact form */}
      {siteSettings.contact_form_enabled && (
        <div>
          <h2 className="text-xs uppercase tracking-[0.2em] text-gray-500 mb-4">Napisz do nas</h2>
          <ContactForm />
        </div>
      )}

      {!siteSettings.contact_form_enabled && socialLinks.length === 0 && (
        <div className="rounded-2xl p-6 text-center text-gray-500" style={{ backgroundColor: "var(--ps-primary-soft)" }}>
          <p>Skontaktuj się z nami przez media społecznościowe.</p>
        </div>
      )}
    </div>
  );
}
