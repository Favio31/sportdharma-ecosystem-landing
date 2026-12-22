import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en', 'fr', 'pt', 'de', 'it'],
  },
  site: 'https://sportdharmaecosystem.com',
  output: 'static',
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'es',
        locales: { es: 'es', en: 'en', fr: 'fr', pt: 'pt', de: 'de', it: 'it' }
      },
      filter: (page) => page !== 'https://sportdharmaecosystem.com/'
    })
  ],
  vite: {
    server: { watch: { ignored: ['**/*.osm.pbf', '**/maki/**', '**/icons/**'] } },
    build: {
      chunkSizeWarningLimit: 5000,
    },
    plugins: [
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src/',
        filename: 'sw.js',
        experimental: { directoryAndTrailingSlashHandler: true },
          devOptions: { enabled: true },
        registerType: 'autoUpdate',
        manifest: {
          name: 'SportDharma Ecosystem',
          short_name: 'SportDharma',
          description: 'Infraestructura libre para quienes viven en ruta',
          theme_color: '#0f172a',
          background_color: '#ffffff',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: '/logo.jpg', sizes: '192x192', type: 'image/jpeg' },
            { src: '/logo.jpg', sizes: '512x512', type: 'image/jpeg' }
          ]
        },
        workbox: {
          importScripts: ['/push-handler.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg}'],
          globIgnores: ['**/push-handler.js'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cacheId: 'sportdharma-v122',
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallbackDenylist: [/^\/api/],
          runtimeCaching: [{
            urlPattern: ({ url }) => url.hostname.endsWith('workers.dev'),
            handler: 'NetworkOnly',
          }],
        }
      })
    ]
  }
});

