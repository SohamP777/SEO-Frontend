// tailwind.config.js
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1e90ff',
        'primary-dark': '#0066dd',
        secondary: '#667eea',
        accent: '#10b981',
        dark: '#0a0a1a',
        darker: '#050510',
      },
      backgroundImage: {
        'space-gradient': 'linear-gradient(135deg, #050510 0%, #0a0a1a 100%)',
        'primary-gradient': 'linear-gradient(135deg, #1e90ff, #667eea)',
      },
      animation: {
        'twinkle': 'twinkle 3s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 12s ease-in-out infinite',
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '0.2' },
          '50%': { opacity: '0.8' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.15' },
          '50%': { opacity: '0.25' },
        },
      },
    },
  },
  plugins: [],
}