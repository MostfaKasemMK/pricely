/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ground: 'rgb(var(--c-ground) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        line: 'rgb(var(--c-border) / <alpha-value>)',
        accent: { DEFAULT: 'rgb(var(--c-accent) / <alpha-value>)', soft: 'rgb(var(--c-accent-soft) / <alpha-value>)' },
        success: { DEFAULT: 'rgb(var(--c-success) / <alpha-value>)', soft: 'rgb(var(--c-success-soft) / <alpha-value>)' },
        warn: { DEFAULT: 'rgb(var(--c-warning) / <alpha-value>)', soft: 'rgb(var(--c-warning-soft) / <alpha-value>)' },
        danger: { DEFAULT: 'rgb(var(--c-error) / <alpha-value>)', soft: 'rgb(var(--c-error-soft) / <alpha-value>)' },
      },
      fontFamily: {
        sans: ['Inter', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
        ar: ['IBM Plex Sans Arabic', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
      },
      borderRadius: { xl: '16px', '2xl': '20px', '3xl': '26px' },
      boxShadow: {
        card: '0 1px 2px rgba(23,23,23,0.04), 0 8px 24px -12px rgba(23,23,23,0.10)',
        lift: '0 2px 6px rgba(23,23,23,0.06), 0 18px 40px -20px rgba(23,23,23,0.18)',
      },
    },
  },
  plugins: [],
}
