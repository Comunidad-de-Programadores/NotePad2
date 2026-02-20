
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    screens: {
      // HU-032: Responsive breakpoints
      'sm': '640px',   // tablet
      'md': '768px',   // tablet
      'lg': '1024px',  // desktop
      'xl': '1280px',  // large desktop
      '2xl': '1536px', // extra large desktop
    },
    extend: {
      colors: {
        // Semantic color tokens
        background: 'var(--color-background)',
        surface: 'var(--color-surface)',
        'surface-secondary': 'var(--color-surface-secondary)',
        'surface-tertiary': 'var(--color-surface-tertiary)',

        'text-primary': 'var(--color-text-primary)',
        'text-secondary': 'var(--color-text-secondary)',
        'text-tertiary': 'var(--color-text-tertiary)',
        'text-on-accent': 'var(--color-text-on-accent)',

        accent: 'var(--color-accent)',
        'accent-hover': 'var(--color-accent-hover)',
        'accent-light': 'var(--color-accent-light)',
        'accent-text': 'var(--color-accent-text)',

        border: 'var(--color-border)',
        'border-hover': 'var(--color-border-hover)',
        'border-strong': 'var(--color-border-strong)',

        overlay: 'var(--color-overlay)',
        'overlay-light': 'var(--color-overlay-light)',

        // Status colors with variants
        success: {
          DEFAULT: 'var(--color-success)',
          light: 'var(--color-success-light)',
          text: 'var(--color-success-text)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          light: 'var(--color-warning-light)',
          text: 'var(--color-warning-text)',
        },
        error: {
          DEFAULT: 'var(--color-error)',
          light: 'var(--color-error-light)',
          text: 'var(--color-error-text)',
        },
        info: {
          DEFAULT: 'var(--color-info)',
          light: 'var(--color-info-light)',
          text: 'var(--color-info-text)',
        },

        // Additional UI colors
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      },
      transitionDuration: {
        theme: '300ms',
      },
      minHeight: {
        'touch': '44px', // HU-032: Minimum touch target size
      },
      minWidth: {
        'touch': '44px', // HU-032: Minimum touch target size
      },
      keyframes: {
        'pulse-subtle': {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.05)', opacity: '0.95' },
        },
        // HU-052: Skeleton pulse animation
        'skeleton-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        // HU-052: Spinner animation
        'spin': {
          'to': { transform: 'rotate(360deg)' },
        },
        // HU-051: Slide animations
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-out-right': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'slide-in-left': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-out-left': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        'slide-in-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'slide-out-down': {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(100%)' },
        },
        // HU-051: Fade animations
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-out': {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        // HU-051: Scale animations
        'scale-in': {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'scale-out': {
          '0%': { transform: 'scale(1)', opacity: '1' },
          '100%': { transform: 'scale(0.95)', opacity: '0' },
        },
      },
      animation: {
        'pulse-subtle': 'pulse-subtle 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'skeleton-pulse': 'skeleton-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin': 'spin 1s linear infinite',
        'slide-in-right': 'slide-in-right 0.25s cubic-bezier(0, 0, 0.2, 1)',
        'slide-out-right': 'slide-out-right 0.25s cubic-bezier(0.4, 0, 1, 1)',
        'slide-in-left': 'slide-in-left 0.25s cubic-bezier(0, 0, 0.2, 1)',
        'slide-out-left': 'slide-out-left 0.25s cubic-bezier(0.4, 0, 1, 1)',
        'slide-in-up': 'slide-in-up 0.25s cubic-bezier(0, 0, 0.2, 1)',
        'slide-out-down': 'slide-out-down 0.25s cubic-bezier(0.4, 0, 1, 1)',
        'fade-in': 'fade-in 0.15s cubic-bezier(0, 0, 0.2, 1)',
        'fade-out': 'fade-out 0.15s cubic-bezier(0.4, 0, 1, 1)',
        'scale-in': 'scale-in 0.25s cubic-bezier(0, 0, 0.2, 1)',
        'scale-out': 'scale-out 0.15s cubic-bezier(0.4, 0, 1, 1)',
      },
    },
  },
  plugins: [],
};
