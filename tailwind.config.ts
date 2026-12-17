import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0D0F0E",
        pink: "#1D6CFF",
        lemon: "#22D07A",
        turq: "#34B7F1",
      },
      fontFamily: {
        display: ["var(--font-display)", "var(--font-ar)", "sans-serif"],
        body: ["var(--font-body)", "var(--font-ar)", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
