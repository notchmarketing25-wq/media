import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0D0F0E",
        pink: "#EE1F6F",
        lemon: "#F0EA1E",
        turq: "#6EC9C4",
      },
      fontFamily: {
        display: ["var(--font-display)", "var(--font-ar)", "sans-serif"],
        body: ["var(--font-body)", "var(--font-ar)", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
