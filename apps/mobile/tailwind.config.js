/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: { brand: { 50: "#fff7ed", 500: "#f97316", 600: "#ea580c", 700: "#c2410c" } },
    },
  },
  plugins: [],
};
