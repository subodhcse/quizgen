// Tailwind CSS ko Next.js ke saath chalane ka config.
// PostCSS CSS ko process karta hai; yeh plugin Tailwind ki classes ko asli CSS banata hai.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;