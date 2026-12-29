/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#070a12',
        night: '#0c111d',
        abyss: '#121828',
        iron: '#1a2133',
        steel: '#262f45',
        mist: '#8c97b0',
        bone: '#e6e1d3',
        gold: { DEFAULT: '#c9a45c', soft: '#e0c488', deep: '#8f6f33' },
        blood: '#b4483f',
        moss: '#6f9a64',
        arcane: '#5b8bb8',
        rarity: {
          common: '#9aa3b5',
          uncommon: '#6f9a64',
          rare: '#5b8bb8',
          epic: '#9477c4',
          legendary: '#d99a3f',
        },
      },
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        pixel: ['"Pixelify Sans"', 'monospace'],
        sans: ['"DM Sans"', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 0 0 1px rgba(201,164,92,0.12), 0 12px 40px -12px rgba(0,0,0,0.7)',
        glow: '0 0 24px -4px rgba(201,164,92,0.35)',
      },
    },
  },
  plugins: [],
}
