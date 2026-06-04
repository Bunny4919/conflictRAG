/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          350: '#b0b9c8',
          850: '#1e293b',
        },
        indigo: {
          650: '#4f46e5',
        }
      }
    },
  },
  plugins: [],
}
