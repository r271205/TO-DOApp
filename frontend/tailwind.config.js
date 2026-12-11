/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['Space Grotesk', 'Inter', 'sans-serif'],
        stats: ['Rajdhani', 'Inter', 'sans-serif'],
        label: ['Orbitron', 'Space Grotesk', 'sans-serif'],
      },
      colors: {
        primary: '#9333EA',
        secondary: '#7C3AED',
        'neon-purple': '#B45CFF',
        accent: '#22D3EE',
        success: '#22C55E',
        warning: '#F59E0B',
        danger: '#EF4444',
        background: '#07080D',
        surface: '#0B0D16',
        sidebar: '#090B13',
        card: '#111421',
        'card-secondary': '#15182A',
        'text-main': '#F8FAFC',
        'text-muted': '#94A3B8',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'neon-purple': '0 0 24px rgba(147, 51, 234, 0.32)',
        'neon-purple-sm': '0 0 14px rgba(180, 92, 255, 0.28)',
        'neon-cyan': '0 0 20px rgba(34, 211, 238, 0.25)',
      },
    },
  },
  plugins: [],
};
