import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

/**
 * Warm editorial palette — kept in sync with the `--color-brand-*` ramp in
 * `globals.css` so utilities and CSS variables match.
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  "#fbf5ee",
          100: "#f6ebdc",
          200: "#ecd4b8",
          300: "#e0b891",
          400: "#cf8f63",
          500: "#b65d3c",
          600: "#9a4a2e",
          700: "#7f3a24",
          800: "#5a2a12",
          900: "#3a1b0b",
        },
      },
      fontFamily: {
        sans:    ["var(--font-sans)",    "Inter",       "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Amatic SC",   "cursive"],
        serif:   ["var(--font-display)", "Amatic SC",   "cursive"], // alias for legacy font-serif usages
        mono:    ["ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [typography],
};

export default config;
