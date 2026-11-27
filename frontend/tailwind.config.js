export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  safelist: [
    'bg-red-500/20',
    'bg-gray-700/40',
    'bg-gray-700/60',
    'bg-green-900/20',
    'bg-red-900/20',
    'scale-[1.01]',
    'scale-[1.02]',
    'animate-pulse',
    'shadow-lg',
    'border-green-900/50',
    'border-red-900/50',
  ],
  theme: {
    extend: {
      fontFamily: { mono: ['JetBrains Mono', 'monospace'] },
      keyframes: {
        flashRed: {
          '0%': { backgroundColor: 'rgba(239,68,68,0.35)' },
          '100%': { backgroundColor: 'rgba(127,29,29,0.1)' },
        },
        flashGray: {
          '0%': { backgroundColor: 'rgba(107,114,128,0.35)' },
          '100%': { backgroundColor: 'transparent' },
        },
        flashGreen: {
          '0%': { backgroundColor: 'rgba(34,197,94,0.25)' },
          '100%': { backgroundColor: 'rgba(20,83,45,0.2)' },
        },
      },
      animation: {
        flashRed: 'flashRed 1.2s ease-out forwards',
        flashGray: 'flashGray 1.2s ease-out forwards',
        flashGreen: 'flashGreen 1.2s ease-out forwards',
      },
    },
  },
  plugins: [],
}
