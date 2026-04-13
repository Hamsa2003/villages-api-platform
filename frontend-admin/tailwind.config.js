/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Syne', 'sans-serif'],
      },
      colors: {
        ink: {
          DEFAULT: '#0D0D0F',
          50: '#F5F5F7',
          100: '#EBEBF0',
          200: '#C8C8D4',
          400: '#8888A0',
          600: '#4D4D66',
          800: '#1A1A2E',
          900: '#0D0D0F',
        },
        brand: {
          DEFAULT: '#5B4FFF',
          light: '#8B82FF',
          dark: '#3D31E0',
          50: '#EEEEFF',
        },
        accent: {
          green: '#00D4A0',
          amber: '#F5A623',
          red:   '#FF4D6A',
          blue:  '#3B9EFF',
        }
      }
    }
  },
  plugins: [],
}
