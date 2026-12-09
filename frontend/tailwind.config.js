/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#6366F1',
        secondary: '#8B5CF6',
        accent: '#06B6D4',
        success: '#10B981',
        danger: '#EF4444',
        background: '#0F172A',
        card: '#1E293B',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
