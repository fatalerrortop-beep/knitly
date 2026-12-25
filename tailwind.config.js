/**
 * Tailwind CSS — дизайн-система Knitly
 *
 * Пути `content` заданы относительно корня проекта, так как `npm run dev|build`
 * всегда исполняется из корня, даже когда Vite `root` указывает на ./src.
 *
 * Цвета не захардкожены, а проксируются в CSS-переменные (--color-*),
 * которые переопределяются темами через [data-theme] на <html>.
 * Это даёт мгновенное переключение 4 тем + кастомный акцент без пересборки CSS.
 */
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="graphite"]', '[data-theme="oled"]', '[data-theme="neon"]'],
  content: ['./src/index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      screens: {
        /* 4-я правая колонка появляется только на широких экранах (≥1200px).
           Брейкпоинты держим в theme.extend, а не в корне конфига: корневой
           `screens` ПЕРЕЗАПИСЫВАЕТ дефолтные sm/md/lg/xl/2xl, которые
           используют ChatStage, ProfileView, SettingsView и FriendsView. */
        wide: '1200px',
        xwide: '1440px',
      },
      colors: {
        rail: 'var(--color-rail)',
        sidebar: 'var(--color-sidebar)',
        dock: 'var(--color-dock)',
        stage: 'var(--color-stage)',
        surface: 'var(--color-surface)',
        elevated: 'var(--color-elevated)',
        hoverbg: 'var(--color-hover)',
        line: 'var(--color-line)',
        accent: 'var(--color-accent)',
        'accent-hover': 'var(--color-accent-hover)',
        'accent-soft': 'var(--color-accent-soft)',
        'accent-fg': 'var(--color-accent-fg)',
        main: 'var(--color-text-main)',
        secondary: 'var(--color-text-secondary)',
        muted: 'var(--color-text-muted)',
        danger: 'var(--color-danger)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        online: 'var(--color-online)',
      },
      fontFamily: {
        sans: [
          '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Inter',
          'Helvetica Neue', 'Arial', 'sans-serif',
        ],
        mono: ['JetBrains Mono', 'SF Mono', 'Cascadia Code', 'Consolas', 'monospace'],
      },
      width: {
        rail: '72px',
        sidebarx: '272px',
        rpanel: '280px',
        rpanelwide: '300px',
      },
      minWidth: {
        rail: '72px',
        sidebarx: '272px',
        rpanelwide: '300px',
      },
      maxWidth: {
        stage: '56rem',      /* max-w-4xl — эргономичная колонка чата, фикс бага 21:9 */
        composer: '56rem',
        modal: '32rem',
        modalwide: '48rem',
      },
      borderRadius: {
        xl2: '14px',
        bubble: '13px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(0,0,0,.14), 0 4px 14px rgba(0,0,0,.10)',
        lift: '0 8px 30px rgba(0,0,0,.28)',
        pop: '0 12px 42px rgba(0,0,0,.42)',
        ring: '0 0 0 3px var(--color-accent-soft)',
        neon: '0 0 18px var(--color-accent-soft), 0 0 42px rgba(124,58,237,.18)',
        pro: '0 0 0 2px var(--color-accent), 0 0 16px var(--color-accent-soft)',
      },
      spacing: {
        4.5: '1.125rem',
        13: '3.25rem',
        18: '4.5rem',
      },
      fontSize: {
        '2xs': ['0.6875rem', '1rem'],
      },
      transitionTimingFunction: {
        snappy: 'cubic-bezier(.2,.8,.2,1)',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'fade-up': {
          from: { opacity: 0, transform: 'translateY(6px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: 0, transform: 'scale(.96)' },
          to: { opacity: 1, transform: 'scale(1)' },
        },
        'slide-right': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'toast-in': {
          from: { opacity: 0, transform: 'translateY(12px) scale(.96)' },
          to: { opacity: 1, transform: 'translateY(0) scale(1)' },
        },
        'pill-grow': {
          from: { height: '8px' },
          to: { height: 'var(--pill-h, 40px)' },
        },
        'rec-pulse': {
          '0%,100%': { boxShadow: '0 0 0 0 var(--color-accent-soft)', opacity: 1 },
          '50%': { boxShadow: '0 0 0 9px transparent', opacity: .65 },
        },
        'eq-bounce': {
          '0%,100%': { transform: 'scaleY(.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
        'typing-dot': {
          '0%,60%,100%': { transform: 'translateY(0)', opacity: .45 },
          '30%': { transform: 'translateY(-3px)', opacity: 1 },
        },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        'shimmer': {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in .18s ease-out both',
        'fade-up': 'fade-up .2s cubic-bezier(.2,.8,.2,1) both',
        'scale-in': 'scale-in .16s cubic-bezier(.2,.8,.2,1) both',
        'slide-right': 'slide-right .22s cubic-bezier(.2,.8,.2,1) both',
        'toast-in': 'toast-in .22s cubic-bezier(.2,.8,.2,1) both',
        'rec-pulse': 'rec-pulse 1.4s ease-in-out infinite',
        'typing-dot': 'typing-dot 1.2s ease-in-out infinite',
        'spin-slow': 'spin-slow 8s linear infinite',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};