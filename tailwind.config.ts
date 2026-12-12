import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17231f",
        muted: "#718078",
        canvas: "#f6f8f5",
        brand: { DEFAULT: "#2f765b", dark: "#20563f", soft: "#e6f1e9" },
      },
      boxShadow: { soft: "0 12px 40px rgba(28, 55, 42, .06)" },
    },
  },
  plugins: [],
};
export default config;
