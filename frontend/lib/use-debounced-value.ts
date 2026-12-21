"use client";

import { useEffect, useState } from "react";

/**
 * useDebouncedValue
 * ────────────────────────────────────────────────────────────────────────────
 * Returns a value that lags behind its input by `delayMs`. Used to avoid
 * re-running expensive filter+sort+render work on every keystroke of a
 * search box.
 *
 * Example:
 *   const [search, setSearch] = useState("");
 *   const debouncedSearch = useDebouncedValue(search, 200);
 *   const filtered = useMemo(() => expensiveFilter(debouncedSearch), [debouncedSearch]);
 *
 * Why not useTransition?
 *   useTransition keeps the UI *interactive* while React re-renders in the
 *   background, but React still runs the full render for every keystroke.
 *   Debouncing skips renders entirely until the user pauses, which is what
 *   we actually want for a 1000-row grid.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}
