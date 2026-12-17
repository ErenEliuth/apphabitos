/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Paleta mínima: blanco, tinta, un solo acento verde de marca
        ink: '#171A1E',
        muted: '#6E7278',
        line: '#E8E9E7',
        primary: '#10B981',
        'primary-dark': '#0B8A66',
        accent: '#E7F6F0',
      },
      fontFamily: {
        sans: ['var(--font-geist)', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      screens: {
        xs: '360px',
        sm: '375px',
        md: '414px',
        lg: '430px',
      },
      animation: {
        'float-slow': 'float 6s ease-in-out infinite',
        rise: 'rise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        pop: 'pop 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
        navprogress: 'navprogress 1.1s ease-in-out infinite',
        'splash-tile': 'splashTile 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        'splash-check': 'splashCheck 0.45s ease-out 0.2s forwards',
        'splash-name': 'splashName 0.5s ease-out 0.35s both',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translate(-50%, 0)' },
          '50%': { transform: 'translate(-50%, -8px)' },
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pop: {
          '0%': { transform: 'scale(0.6)' },
          '100%': { transform: 'scale(1)' },
        },
        navprogress: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(340%)' },
        },
        splashTile: {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        splashCheck: {
          '0%': { strokeDashoffset: '80' },
          '100%': { strokeDashoffset: '0' },
        },
        splashName: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
