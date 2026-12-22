"use client";

import { buildMailto } from "@/lib/mailto";
import { useCopyToClipboard } from "@/lib/use-copy-to-clipboard";

/** Contact address with "write" and "copy" actions. Copy covers visitors without a mail app. */
export function ContactEmail({ email }: { email: string }) {
  const { copied, copy } = useCopyToClipboard();
  const href = buildMailto({ to: email });

  return (
    <div className="surface p-6">
      <a href={href} className="link-accent text-lg sm:text-xl break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2">
        {email}
      </a>
      <div className="flex flex-wrap gap-3 mt-5">
        <a href={href} className="btn-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2">
          Napisz e-mail
        </a>
        <button type="button" onClick={() => copy(email)} className="btn-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2">
          <span aria-live="polite">{copied ? "Skopiowano" : "Kopiuj adres"}</span>
        </button>
      </div>
    </div>
  );
}
