"use client";

import { buildMailto, buildTel } from "@/lib/contact-links";
import { useCopyToClipboard } from "@/lib/use-copy-to-clipboard";

interface Props {
  phone: string | null;
  email: string | null;
}

/** Main contact channels. A channel without a value is left out. */
export function ContactMethods({ phone, email }: Props) {
  return (
    <ul className="surface divide-y divide-[var(--border-subtle)] px-6">
      {phone && (
        <ContactMethod label="Telefon" value={phone} href={buildTel(phone)} action="Zadzwoń" copyAction="Kopiuj numer" />
      )}
      {email && (
        <ContactMethod label="E-mail" value={email} href={buildMailto({ to: email })} action="Napisz e-mail" copyAction="Kopiuj adres" />
      )}
    </ul>
  );
}

interface ContactMethodProps {
  label: string;
  value: string;
  href: string;
  action: string;
  copyAction: string;
}

/** Copy covers visitors whose device has no phone or mail app. */
function ContactMethod({ label, value, href, action, copyAction }: ContactMethodProps) {
  const { copied, copy } = useCopyToClipboard();

  return (
    <li className="flex flex-col items-start gap-4 py-6">
      <div>
        <p className="eyebrow">{label}</p>
        <p className="text-lg sm:text-xl font-medium tabular-nums text-[var(--text-primary)] break-all">{value}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a href={href} className="btn-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2">
          {action}
        </a>
        <button type="button" onClick={() => copy(value)} className="btn-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2">
          <span aria-live="polite">{copied ? "Skopiowano" : copyAction}</span>
        </button>
      </div>
    </li>
  );
}
