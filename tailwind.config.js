/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    ink: "#0f2a2e", teal: { 50:"#effbfa",100:"#d3f4f1",500:"#12a39a",600:"#0d8a82",700:"#0b6f69",900:"#0a3b3b" },
    sand: { 50:"#fdf9f3",100:"#f8efe0",300:"#ecd7b0",500:"#d9a441" },
  }, fontFamily: { sans: ["system-ui","Segoe UI","Tahoma","Arial","sans-serif"] } } },
  plugins: [],
};
