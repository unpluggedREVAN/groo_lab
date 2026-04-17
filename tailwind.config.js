/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        pg: {
          navy: '#003087',
          blue: '#0057A8',
          lightblue: '#1976D2',
          red: '#C41230',
        },
        dark: {
          900: '#080E1A',
          800: '#0C1626',
          700: '#111D2E',
          600: '#162436',
          500: '#1B2C40',
          400: '#213348',
          300: '#2A3F55',
          200: '#374F65',
          100: '#4A6278',
        },
        brand: {
          primary: '#1565C0',
          light: '#1E88E5',
          dim: '#0D47A1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-in-out',
        'slide-in': 'slideIn 0.25s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
