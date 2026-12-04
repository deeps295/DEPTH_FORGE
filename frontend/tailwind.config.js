/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0F172A",
          950: "#080D1A",
          900: "#0F172A",
          800: "#1E293B",
          700: "#334155",
          600: "#475569",
          500: "#64748B",
        },
        pearl: {
          DEFAULT: "#F8FAFC",
          50: "#FFFFFF",
          100: "#F8FAFC",
          200: "#F1F5F9",
          300: "#E2E8F0",
        },
        coral: {
          DEFAULT: "#FF6B6B",
          50: "#FFF1F1",
          100: "#FFE1E1",
          200: "#FFC7C7",
          400: "#FF8585",
          500: "#FF6B6B",
          600: "#F05252",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      borderRadius: {
        card: "1.25rem",
        "card-lg": "1.5rem",
      },
      boxShadow: {
        soft: "0 14px 40px -12px rgba(15, 23, 42, 0.08)",
        glass: "0 20px 50px -16px rgba(15, 23, 42, 0.12)",
        coral: "0 14px 32px -10px rgba(255, 107, 107, 0.42)",
      },
    },
  },
  plugins: [],
};
