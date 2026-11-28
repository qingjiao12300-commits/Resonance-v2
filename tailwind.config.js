/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: { colors: { night: { 900:'#0b0e1a', 800:'#11152a', 700:'#1b2140' }, gold: { DEFAULT:'#e9b558', dim:'#a97e1f' } }, fontFamily: { serif: ['"Noto Serif SC"','"Songti SC"','Georgia','serif'] } } },
  plugins: [],
};
