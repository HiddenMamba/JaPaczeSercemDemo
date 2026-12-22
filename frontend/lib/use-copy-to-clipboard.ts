"use client";

import { useEffect, useState } from "react";

/**
 * Copies text and reports `copied` for a moment afterwards. Stays false when
 * the browser refuses (e.g. plain-http pages), so the UI never claims a copy
 * that did not happen.
 */
export function useCopyToClipboard(resetMs = 2000) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), resetMs);
    return () => clearTimeout(id);
  }, [copied, resetMs]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return { copied, copy };
}
