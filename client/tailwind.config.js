/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#F5F7F2",
        paper: "#090B0A",
        secondary: "#111512",
        surface: "#171C18",
        signal: "#B7FF3C",
        muted: "#929A91",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 45px rgba(0, 0, 0, 0.32)",
      },
    },
  },
  plugins: [],
};
