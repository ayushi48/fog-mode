/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
      },
      colors: {
        // Theme colours come from CSS variables (index.css), so the light and dark
        // themes swap them without changing any class names.
        night: { 950: v('night-950'), 900: v('night-900'), 800: v('night-800'), 700: v('night-700'), 600: v('night-600') },
        slate: { 50: v('slate-50'), 100: v('slate-100'), 200: v('slate-200'), 300: v('slate-300'), 400: v('slate-400'), 500: v('slate-500'), 600: v('slate-600'), 700: v('slate-700'), 800: v('slate-800'), 900: v('slate-900') },
        white: v('fg'),
        ink: '#060a14', // always dark: text on yellow buttons
        lamp: { 300: '#ffd98a', 400: '#ffc857', 500: '#f5a524' },
        safe: '#22c55e',
        risk: '#f59e0b',
        miss: '#ef4444',
      },
      keyframes: {
        fogA: { '0%': { transform: 'translateX(-25%)' }, '100%': { transform: 'translateX(25%)' } },
        fogB: { '0%': { transform: 'translateX(20%)' }, '100%': { transform: 'translateX(-20%)' } },
        train: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100vw)' } },
        glow: { '0%,100%': { opacity: 0.55 }, '50%': { opacity: 1 } },
        dash: { to: { strokeDashoffset: '-40' } },
        trainBack: { '0%': { transform: 'translateX(110vw)' }, '100%': { transform: 'translateX(-60vw)' } },
        blinkRed: { '0%,45%': { fill: '#ef4444' }, '50%,95%': { fill: '#f59e0b' }, '100%': { fill: '#22c55e' } },
        floatUp: { '0%': { transform: 'translateY(0)', opacity: 0 }, '15%': { opacity: 0.8 }, '100%': { transform: 'translateY(-120px)', opacity: 0 } },
        slideLeft: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        slideRight: { '0%': { transform: 'translateX(-50%)' }, '100%': { transform: 'translateX(0)' } },
        wiggle: { '0%,60%,100%': { transform: 'rotate(0)' }, '10%,30%': { transform: 'rotate(-14deg)' }, '20%,40%': { transform: 'rotate(14deg)' } },
        pulseRing: { '0%': { transform: 'scale(.8)', opacity: 0.8 }, '100%': { transform: 'scale(2.2)', opacity: 0 } },
      },
      animation: {
        fogA: 'fogA 28s ease-in-out infinite alternate',
        fogB: 'fogB 36s ease-in-out infinite alternate',
        fogC: 'fogA 46s ease-in-out infinite alternate-reverse',
        train: 'train 14s linear infinite',
        glow: 'glow 2.4s ease-in-out infinite',
        dash: 'dash 1.2s linear infinite',
        trainSlow: 'train 16s linear infinite',
        trainBack: 'trainBack 34s linear infinite',
        signal: 'blinkRed 6s steps(1) infinite',
        floatUp: 'floatUp 6s ease-out infinite',
        slideLeft: 'slideLeft 40s linear infinite',
        slideLeftFast: 'slideLeft 28s linear infinite',
        slideRightFast: 'slideRight 28s linear infinite',
        pulseRing: 'pulseRing 2s ease-out infinite',
        wiggle: 'wiggle 1.6s ease-in-out infinite',
        dashMove: 'dash 1.2s linear infinite',
      },
    },
  },
  plugins: [],
};
