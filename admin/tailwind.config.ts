import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#6B1A24",
          dark: "#4E1018",
          soft: "#F7E6E8",
          muted: "#C4A0A5",
        },
        cream: {
          DEFAULT: "#FBF7F2",
          card: "#FFFFFF",
        },
        ink: {
          DEFAULT: "#1C1416",
          soft: "#5C5154",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 12px 40px rgba(80, 24, 32, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
