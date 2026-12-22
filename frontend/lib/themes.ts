// ─── Colour themes ───────────────────────────────────────────────────────────
// Single source of truth for every site colour. Directus stores only the theme
// id (`page_style.theme`); this module turns it into the `--ps-*` custom
// properties that `app/theme-tokens.css` maps onto semantic tokens.
//
// Adding a theme:
//   1. add an entry to THEMES below,
//   2. add the same id to the `page_style.theme` choices in
//      `directus/schema-snapshot.json`, then run `directus/patch-page-style`.
//
// Rules (unslop colour contract): light paper background, one accent, no neon
// or gradients, WCAG AA (4.5:1) for text. `japacze_bright_legacy` is the one
// deliberate contrast exception.

interface ThemeColors {
  /** The one accent: buttons, links, focus ring, banner. */
  primary: string;
  /** Text on top of `primary`. */
  accentForeground: string;
  /** Text-link colour, when `primary` itself is too light to read. */
  link?: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  /** Hover fills and image placeholders. */
  interactive: string;
  text: string;
  textMuted: string;
  border: string;
  footerBg: string;
}

const PAPER_WHITE = "#fffaf2";

/** Neutrals of the original terracotta design, shared by both orange themes. */
const TERRACOTTA_NEUTRALS = {
  bg: "#faf6f0",
  surface: "#ffffff",
  surfaceAlt: "#fbf6ee",
  interactive: "#f0e6d8",
  text: "#2b241f",
  textMuted: "#6b6058",
  border: "#ddd0c0",
  footerBg: "#221b15",
};

export const THEMES = {
  terakota: {
    ...TERRACOTTA_NEUTRALS,
    primary: "#9f4b2d",
    accentForeground: PAPER_WHITE,
  },
  japacze_bright_legacy: {
    ...TERRACOTTA_NEUTRALS,
    primary: "#b65d3c",
    accentForeground: "#ffffff",
    link: "#8c4324",
  },
  czerwien: {
    primary: "#a83228",
    accentForeground: PAPER_WHITE,
    bg: "#f3f0e8",
    surface: "#faf8f2",
    surfaceAlt: "#fffdf8",
    interactive: "#e2dccf",
    text: "#1c1b18",
    textMuted: "#68635b",
    border: "#c8c1b4",
    footerBg: "#211715",
  },
  lesna_zielen: {
    primary: "#2f5d43",
    accentForeground: PAPER_WHITE,
    bg: "#f3f1e7",
    surface: "#fbfaf4",
    surfaceAlt: "#fefdf9",
    interactive: "#e1e2d3",
    text: "#1b211c",
    textMuted: "#5c6459",
    border: "#c5c9b6",
    footerBg: "#17231c",
  },
  oliwka: {
    primary: "#5c6428",
    accentForeground: PAPER_WHITE,
    bg: "#f4f2e6",
    surface: "#fbfaf3",
    surfaceAlt: "#fefdf8",
    interactive: "#e5e3cf",
    text: "#1f2016",
    textMuted: "#62624f",
    border: "#cbc9ae",
    footerBg: "#1f2114",
  },
  morski: {
    primary: "#1f6560",
    accentForeground: PAPER_WHITE,
    bg: "#f0f2ec",
    surface: "#fafbf7",
    surfaceAlt: "#fdfefb",
    interactive: "#dfe5dd",
    text: "#182120",
    textMuted: "#576462",
    border: "#c0cbc4",
    footerBg: "#12211f",
  },
  granat: {
    primary: "#274c77",
    accentForeground: PAPER_WHITE,
    bg: "#f2f1ec",
    surface: "#fbfaf7",
    surfaceAlt: "#fefdfb",
    interactive: "#e2e3e1",
    text: "#181d24",
    textMuted: "#5b626b",
    border: "#c5c9cc",
    footerBg: "#141d29",
  },
  przydymiony_blekit: {
    primary: "#3f6079",
    accentForeground: PAPER_WHITE,
    bg: "#eff1f1",
    surface: "#fafbfb",
    surfaceAlt: "#fdfefe",
    interactive: "#dde3e5",
    text: "#1b2024",
    textMuted: "#5a646b",
    border: "#c2cbcf",
    footerBg: "#19232b",
  },
  burgund: {
    primary: "#7a2638",
    accentForeground: PAPER_WHITE,
    bg: "#f5f0ea",
    surface: "#fcf9f5",
    surfaceAlt: "#fffdfa",
    interactive: "#e9dfd6",
    text: "#221a1b",
    textMuted: "#6a5d5c",
    border: "#d2c4b9",
    footerBg: "#25141a",
  },
  przygaszony_roz: {
    primary: "#9c4257",
    accentForeground: PAPER_WHITE,
    bg: "#f8f1ee",
    surface: "#fefaf8",
    surfaceAlt: "#fffdfc",
    interactive: "#efe0dc",
    text: "#261c1e",
    textMuted: "#6d5e60",
    border: "#dbc6c2",
    footerBg: "#28181d",
  },
  ochra: {
    primary: "#805600",
    accentForeground: PAPER_WHITE,
    bg: "#f7f2e4",
    surface: "#fdfaf1",
    surfaceAlt: "#fffdf8",
    interactive: "#ebe2c9",
    text: "#231e14",
    textMuted: "#695f4c",
    border: "#d3c7a6",
    footerBg: "#241d10",
  },
  czekolada: {
    primary: "#6f4a32",
    accentForeground: PAPER_WHITE,
    bg: "#f5efe6",
    surface: "#fcf9f3",
    surfaceAlt: "#fffdf9",
    interactive: "#e9dfd1",
    text: "#241c16",
    textMuted: "#6b5f55",
    border: "#d0c2b0",
    footerBg: "#231914",
  },
  grafit: {
    primary: "#3a3a38",
    accentForeground: PAPER_WHITE,
    bg: "#f3f2ee",
    surface: "#fbfaf7",
    surfaceAlt: "#fefdfb",
    interactive: "#e4e2dc",
    text: "#1c1c1a",
    textMuted: "#62615c",
    border: "#c9c6be",
    footerBg: "#1b1b1a",
  },
} satisfies Record<string, ThemeColors>;

export type ThemeId = keyof typeof THEMES;

/** Used when Directus has no theme selected (or is unreachable). */
export const DEFAULT_THEME_ID: ThemeId = "japacze_bright_legacy";

/** Whitelist an untrusted CMS value; anything unknown becomes the default. */
export function resolveThemeId(value: unknown): ThemeId {
  return typeof value === "string" && Object.hasOwn(THEMES, value)
    ? (value as ThemeId)
    : DEFAULT_THEME_ID;
}

export function buildThemeVars(id: ThemeId): Record<string, string> {
  const theme: ThemeColors = THEMES[id];
  return {
    "--ps-primary":           theme.primary,
    "--ps-accent-foreground": theme.accentForeground,
    "--ps-link":              theme.link ?? theme.primary,
    "--ps-bg":                theme.bg,
    "--ps-surface":           theme.surface,
    "--ps-surface-alt":       theme.surfaceAlt,
    "--ps-interactive":       theme.interactive,
    "--ps-text":              theme.text,
    "--ps-text-muted":        theme.textMuted,
    "--ps-border":            theme.border,
    "--ps-footer-bg":         theme.footerBg,
  };
}
