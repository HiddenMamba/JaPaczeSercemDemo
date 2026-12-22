"use client";

import type { ReactNode } from "react";
import { CheckIcon, CopyIcon, MailIcon, PhoneIcon } from "@/components/ContactIcons";
import { buildMailto, buildTel } from "@/lib/contact-links";
import { useCopyToClipboard } from "@/lib/use-copy-to-clipboard";

interface Props {
  phone: string | null;
  email: string | null;
}

/** Main contact channels. A channel without a value is left out. */
export function ContactMethods({ phone, email }: Props) {
  return (
    <ul className="flex flex-col gap-6">
      {phone && (
        <ContactMethod label="Telefon" value={phone} href={buildTel(phone)} icon={<PhoneIcon className="h-6 w-6" />} copyLabel="Kopiuj numer" />
      )}
      {email && (
        <ContactMethod label="E-mail" value={email} href={buildMailto({ to: email })} icon={<MailIcon className="h-6 w-6" />} copyLabel="Kopiuj adres" />
      )}
    </ul>
  );
}

interface ContactMethodProps {
  label: string;
  value: string;
  href: string;
  icon: ReactNode;
  copyLabel: string;
}

/**
 * The whole row is the link. Copy is for desktops without a phone or mail
 * app; on small screens tapping the row is enough, so the button is hidden.
 */
function ContactMethod({ label, value, href, icon, copyLabel }: ContactMethodProps) {
  const { copied, copy } = useCopyToClipboard();

  return (
    <li className="flex items-center gap-3">
      <a
        href={href}
        className="group flex min-w-0 items-center gap-3 sm:gap-4 rounded-[var(--radius-xl)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:opacity-80"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[var(--radius-xl)] bg-[var(--ps-primary-muted)] text-[color:var(--ps-link)] transition-colors motion-reduce:transition-none group-hover:bg-[var(--accent)] group-hover:text-[color:var(--accent-foreground)] sm:h-14 sm:w-14">
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block text-sm text-[var(--text-muted)]">{label}</span>
          <span className="block font-semibold tabular-nums text-[var(--text-primary)] [overflow-wrap:anywhere] transition-colors motion-reduce:transition-none group-hover:text-[color:var(--ps-link)] sm:text-xl">
            {value}
          </span>
        </span>
      </a>
      <button
        type="button"
        onClick={() => copy(value)}
        aria-label={copyLabel}
        title={copyLabel}
        className="hidden h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-xl)] text-[var(--text-muted)] transition-colors motion-reduce:transition-none hover:bg-[var(--interactive)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 active:opacity-80 sm:grid"
      >
        {copied ? <CheckIcon className="h-5 w-5" /> : <CopyIcon className="h-5 w-5" />}
      </button>
      <span role="status" className="sr-only">{copied ? "Skopiowano" : ""}</span>
    </li>
  );
}
