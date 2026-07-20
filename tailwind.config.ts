import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Custom neon vibes matching DICE / Luma nightlife styles
        vivid: {
          purple: "#a855f7", // Electric Purple
          teal: "#14b8a6",   // Neon Teal
          dark: "#0b0b0f",   // Deep obsidian space
          gray: "#16161f"
        }
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"]
      }
    },
  },
  plugins: [],
};
export default config;
