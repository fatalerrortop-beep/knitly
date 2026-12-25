/**
 * Knitly UI — конфигурация Vite
 *
 * Архитектурное решение по аудиту:
 *  - `root` указывает на ./src, поэтому Vite физически не видит и не может перезаписать
 *    легаси-прототип в корне (index.html / app.js / style.css / privacy.html) и ядро
 *    P2P+crypto (local-vault.js / p2p-mesh.js / crypto-worker.js / i18n.js / sw.js / manifest.json).
 *  - Прототип остаётся нетронутым и работает как раньше; React-слой полностью независим.
 *  - PostCSS-плагины инлайнятся: при нестандартном `root` поиск postcss.config.js хрупкий,
 *    инлайн-конфиг гарантирует чистую сборку без внешних шагов.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import { fileURLToPath } from 'node:url';

import tailwindConfig from './tailwind.config.js';

const resolvePath = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: resolvePath('./src'),
  base: './',
  publicDir: false, // легаси-корень (sw.js/manifest.json) не belongs в React-сборку — UI независим
  plugins: [react()],

  css: {
    postcss: {
      plugins: [tailwindcss({ config: resolvePath('./tailwind.config.js') }), autoprefixer()],
    },
  },

  resolve: {
    alias: {
      '@': resolvePath('./src'),
      '@components': resolvePath('./src/components'),
      '@mock': resolvePath('./src/mock'),
      '@lib': resolvePath('./src/lib'),
    },
  },

  build: {
    outDir: resolvePath('../dist'),
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          icons: ['lucide-react'],
        },
      },
    },
  },

  server: {
    port: 5173,
    strictPort: false,
    host: true,
    fs: { allow: [resolvePath('./')] },
  },

  preview: { port: 4173 },
});