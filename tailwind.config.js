/** @type {import("tailwindcss").Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        void: '#050508',
        night: '#0d0d1a',
        primary: '#FF6900',
        accent: {
          orange: '#FF6900',
          purple: '#FF6900',
          cyan: '#FF6900',
          amber: '#CC5500',
          red: '#994400',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        glass: '0 24px 80px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.03)',
        glow: '0 0 0 1px rgba(255, 105, 0, 0.15), 0 18px 60px rgba(255, 105, 0, 0.16)',
        orange: '0 0 24px rgba(255, 105, 0, 0.35)',
        purple: '0 0 24px rgba(255, 105, 0, 0.35)',
        cyan: '0 0 24px rgba(255, 105, 0, 0.35)',
      },
      animation: {
        'fade-in-up': 'fadeInUp 700ms ease-out both',
        'float-orb': 'floatOrb 22s ease-in-out infinite',
        'float-orb-alt': 'floatOrbAlt 28s ease-in-out infinite',
        'wifi-pulse': 'wifiPulse 2s ease-in-out infinite',
        'signal-pulse': 'signalPulse 2.4s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
        'radar-sweep': 'radarSweep 3.2s linear infinite',
        'reveal-secret': 'revealSecret 320ms ease-out both',
        spark: 'spark 2.8s linear infinite',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        floatOrb: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(18px, -22px, 0) scale(1.08)' },
        },
        floatOrbAlt: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(-24px, 24px, 0) scale(0.94)' },
        },
        wifiPulse: {
          '0%, 100%': { opacity: '0.72', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.08)' },
        },
        signalPulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.85' },
          '50%': { transform: 'scale(1.06)', opacity: '1' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(120%)' },
        },
        radarSweep: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        revealSecret: {
          '0%': { opacity: '0.5', filter: 'blur(8px)' },
          '100%': { opacity: '1', filter: 'blur(0)' },
        },
        spark: {
          '0%': { strokeDashoffset: '140' },
          '100%': { strokeDashoffset: '0' },
        },
      },
    },
  },
  plugins: [],
};
