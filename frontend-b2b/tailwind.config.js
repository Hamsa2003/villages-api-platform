/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
        display: ['Cabinet Grotesk', 'Plus Jakarta Sans', 'sans-serif'],
      },
      colors: {
        surface: { DEFAULT: '#F8F7FF', 50: '#FFFFFF', 100: '#F0EFFF', 200: '#DDD9FF' },
        indigo: {
          DEFAULT: '#4338CA', light: '#6366F1', dark: '#312E81',
          50: '#EEF2FF', 100: '#E0E7FF',
        },
        emerald: { DEFAULT: '#059669', light: '#34D399', 50: '#ECFDF5' },
        rose:    { DEFAULT: '#E11D48', light: '#FB7185', 50: '#FFF1F2' },
        amber:   { DEFAULT: '#D97706', light: '#FCD34D', 50: '#FFFBEB' },
        slate:   { 50: '#F8FAFC', 100: '#F1F5F9', 200: '#E2E8F0', 400: '#94A3B8', 600: '#475569', 800: '#1E293B', 900: '#0F172A' },
      }
    }
  },
  plugins: [],
}
