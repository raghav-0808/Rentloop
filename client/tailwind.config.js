/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#171915",
        paper: "#f3f4f1",
        signal: "#d8ff3f",
        muted: "#777b73",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 55px rgba(27, 30, 23, 0.08)",
      },
    },
  },
  plugins: [],
};
