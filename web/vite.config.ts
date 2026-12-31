import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const api = { '/api': 'http://127.0.0.1:3100' }

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: '/', name: 'learn Lingo', short_name: 'learn Lingo', description: 'کلمه‌های کلاس زبان، با فلش‌کارت و آزمون',
        lang: 'fa', dir: 'rtl', start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait',
        background_color: '#ffc629', theme_color: '#ffc629',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App files only. There is no runtime caching, so sound can never end up in a cache.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/*-{cyrillic,cyrillic-ext,vietnamese,hebrew,extra}-*.woff2'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  // Fonts stay as separate files so the browser only fetches the subsets a page needs.
  build: { target: 'es2022', assetsInlineLimit: 0 },
  server: { proxy: api },
  preview: { proxy: api },
})
