"use client";

import { useState, useMemo, useTransition } from "react";
import { CatCard } from "./CatCard";
import { CatSlideout } from "./CatSlideout";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type { CatResolved } from "@/lib/types";
import { CAT_CATEGORIES, CATEGORY_LABELS, type CatCategory } from "@/lib/cat-category";
import { CAT_GENDERS_FILTERABLE, GENDER_LABELS, type CatGender } from "@/lib/cat-gender";
import { CAT_SORT_VALUES, SORT_LABELS, type CatSort } from "@/lib/cat-sort";
import { ADOPTION_BROWSE_STATUSES, DEFAULT_BROWSE_STATUSES, STATUS_LABELS, type CatStatus } from "@/lib/cat-status";

interface Trait {
  id: string;
  label: string;
  icon: string | null;
}

interface Props {
  cats: CatResolved[];
  traits: Trait[];
}

export function CatBrowser({ cats, traits }: Props) {
  const [, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  // Debounced copy drives the heavy filter+sort; the raw `search` drives the
  // input. 200 ms is below human-perception threshold for "snappy" but high
  // enough to coalesce typical typing bursts into one re-render.
  const debouncedSearch = useDebouncedValue(search, 200);
  const [sort, setSort] = useState<CatSort>("joined_desc");
  // Multi-select: empty set = "all" (show everything)
  const [categories, setCategories] = useState<Set<CatCategory>>(new Set());
  const [genders, setGenders] = useState<Set<CatGender>>(new Set());
  const [statuses, setStatuses] = useState<Set<CatStatus>>(new Set(DEFAULT_BROWSE_STATUSES));
  const [selectedTraits, setSelectedTraits] = useState<Set<string>>(new Set());
  const [slideoutCat, setSlideoutCat] = useState<string | null>(null);

  const filtered = useMemo(() => {
    // Lowercase once per debounced search change, not once per cat.
    const q = debouncedSearch.trim().toLowerCase();

    const result = cats.filter((cat) => {
      if (q && !cat.name.toLowerCase().includes(q)) return false;
      if (categories.size > 0 && !categories.has(cat.category)) return false;
      if (genders.size > 0 && !genders.has(cat.gender)) return false;
      if (statuses.size > 0 && !statuses.has(cat.status)) return false;
      if (selectedTraits.size > 0) {
        const catTraitIds = new Set(cat.traits.map((tr) => tr.id));
        for (const traitId of selectedTraits) {
          if (!catTraitIds.has(traitId)) return false;
        }
      }
      return true;
    });

    // Client-side sort
    return [...result].sort((a, b) => {
      switch (sort) {
        case "name":        return a.name.localeCompare(b.name, "pl");
        case "age_asc":     return (a.date_of_birth ?? "9999") > (b.date_of_birth ?? "9999") ? -1 : 1;
        case "age_desc":    return (a.date_of_birth ?? "0000") < (b.date_of_birth ?? "0000") ? -1 : 1;
        case "joined_desc": return (b.date_joined ?? b.id) > (a.date_joined ?? a.id) ? 1 : -1;
        case "joined_asc":  return (a.date_joined ?? a.id) > (b.date_joined ?? b.id) ? 1 : -1;
        default:            return 0;
      }
    });
  }, [cats, debouncedSearch, categories, genders, statuses, selectedTraits, sort]);

  function toggleCategory(v: CatCategory) {
    startTransition(() => setCategories((prev) => { const n = new Set(prev); n.has(v) ? n.delete(v) : n.add(v); return n; }));
  }
  function toggleGender(v: CatGender) {
    startTransition(() => setGenders((prev) => { const n = new Set(prev); n.has(v) ? n.delete(v) : n.add(v); return n; }));
  }
  function toggleStatus(v: CatStatus) {
    startTransition(() => setStatuses((prev) => { const n = new Set(prev); n.has(v) ? n.delete(v) : n.add(v); return n; }));
  }
  function toggleTrait(id: string) {
    startTransition(() => setSelectedTraits((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; }));
  }

  function randomCat() {
    const pool = filtered.length > 0 ? filtered : cats.filter((c) => c.status === "available");
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setSlideoutCat(pick.id);
  }

  const randomizedCat = cats.find((c) => c.id === slideoutCat);

  return (
    <div>
      {/* Filters — `surface` matches `.card` so the panel reads as one coherent
          neutral with the cat grid below it instead of fighting it. */}
      <div className="surface p-4 mb-8 space-y-4" role="region" aria-label="Filtry katalogu kotów">
        <div className="flex gap-3 flex-wrap">
          <label className="sr-only" htmlFor="cat-browser-search">Szukaj po imieniu</label>
          <input aria-label="Szukaj po imieniu"
            id="cat-browser-search"
            type="search"
            placeholder="Szukaj po imieniu…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input flex-1 min-w-[160px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px motion-reduce:transition-none motion-reduce:transform-none"
          />
          <SortSelect value={sort} onChange={setSort} />
          <button
            type="button"
            onClick={randomCat}
            className="btn-secondary py-2 px-4 text-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Wylosuj kota z aktualnie wyfiltrowanej listy"
          >
            Losowy kot
          </button>
        </div>

        <div className="flex flex-wrap gap-4">
          {/* Status multi-select */}
          <FilterGroup label="Status">
            <Chip
              active={statuses.size === 0}
              onClick={() => startTransition(() => setStatuses(new Set()))}
            >
              Wszystkie
            </Chip>
            {ADOPTION_BROWSE_STATUSES.map((v) => (
              <Chip key={v} active={statuses.has(v)} onClick={() => toggleStatus(v)}>
                {STATUS_LABELS[v]}
              </Chip>
            ))}
          </FilterGroup>

          {/* Category multi-select */}
          <FilterGroup label="Wiek">
            <Chip
              active={categories.size === 0}
              onClick={() => startTransition(() => setCategories(new Set()))}
            >
              Wszystkie
            </Chip>
            {CAT_CATEGORIES.map((v) => (
              <Chip key={v} active={categories.has(v)} onClick={() => toggleCategory(v)}>
                {CATEGORY_LABELS[v]}
              </Chip>
            ))}
          </FilterGroup>

          {/* Gender single-select style (still multi internally) */}
          <FilterGroup label="Płeć">
            <Chip
              active={genders.size === 0}
              onClick={() => startTransition(() => setGenders(new Set()))}
            >
              Wszystkie
            </Chip>
            {CAT_GENDERS_FILTERABLE.map((v) => (
              <Chip key={v} active={genders.has(v)} onClick={() => toggleGender(v)}>
                {GENDER_LABELS[v]}
              </Chip>
            ))}
          </FilterGroup>
        </div>

        {traits.length > 0 && (
          <div>
            <p className="eyebrow mb-2">Cechy szczególne</p>
            <div className="flex flex-wrap gap-1.5">
              {traits.map((trait) => (
                <Chip key={trait.id} active={selectedTraits.has(trait.id)} onClick={() => toggleTrait(trait.id)}>
                  {trait.icon} {trait.label}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {/* Active filters summary + clear */}
        {(categories.size > 0 || genders.size > 0 || statuses.size > 0 || selectedTraits.size > 0 || search) && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSort("joined_desc");
              setCategories(new Set());
              setGenders(new Set());
              setStatuses(new Set());
              setSelectedTraits(new Set());
            }}
            className="link-accent text-xs"
          >
            Wyczyść filtry
          </button>
        )}
      </div>

      {randomizedCat && (
        <CatSlideout
          cat={randomizedCat}
          open={slideoutCat === randomizedCat.id}
          onClose={() => setSlideoutCat(null)}
        />
      )}

      <p className="text-sm text-[var(--text-muted)] mb-4" aria-live="polite">
        Znaleziono: <strong className="tabular-nums">{filtered.length}</strong> {filtered.length === 1 ? "kot" : "kotów"}
      </p>

      {filtered.length === 0 ? (
        <div className="text-center py-16" role="status">
          <p className="text-[var(--text-muted)] mb-3 max-w-prose mx-auto">
            Nie znaleziono kotów z wybranymi filtrami. Spróbuj poluzować filtry albo wyczyścić je wszystkie.
          </p>
          <button
            type="button"
            onClick={() => { setSearch(""); setCategories(new Set()); setGenders(new Set()); setStatuses(new Set()); setSelectedTraits(new Set()); }}
            className="btn-secondary text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
          >
            Wyczyść filtry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((cat) => (
            <CatCard key={cat.id} cat={cat} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Compact pill-styled sort select.
 *
 * Sized to its content (no `w-full`), uses the warm brand accent on hover
 * and focus, and injects a chevron via a background SVG so the native
 * dropdown arrow doesn't look generic.
 */
function SortSelect({ value, onChange }: { value: CatSort; onChange: (v: CatSort) => void }) {
  const chevron =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%231c1b18' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")";
  return (
    <label className="relative inline-flex items-center gap-2 eyebrow shrink-0">
      <span className="hidden sm:inline">Sortuj</span>
      <select aria-label="Sortowanie listy kotów"
        value={value}
        onChange={(e) => onChange(e.target.value as CatSort)}
        className="appearance-none rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-1)] py-2 pl-4 pr-9 text-sm text-[var(--text-primary)] font-medium transition-colors motion-reduce:transition-none hover:border-[var(--accent)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_25%,transparent)] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        style={{
          backgroundImage: chevron,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 0.9rem center",
          backgroundSize: "0.75rem",
        }}
      >
        {CAT_SORT_VALUES.map((v) => (
          <option key={v} value={v}>{SORT_LABELS[v]}</option>
        ))}
      </select>
    </label>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 flex-wrap" role="group" aria-label={label}>
      <span className="eyebrow shrink-0">{label}:</span>
      {children}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`badge cursor-pointer transition-colors motion-reduce:transition-none active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 border ${
        active
          ? "text-[var(--accent-foreground)] border-transparent bg-[var(--accent)]"
          : "bg-[var(--surface-1)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--text-muted)]"
      }`}
    >
      {children}
    </button>
  );
}
