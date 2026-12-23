import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate, NetworkOnly } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import { clientsClaim } from 'workbox-core';

// Precache de assets de build (inyectado automáticamente)
precacheAndRoute(self.__WB_MANIFEST);

// Limpieza de cachés outdated
cleanupOutdatedCaches();

// Navegación offline (NetworkFirst para HTML)
registerRoute(
  ({ request }) => request.mode === 'navigate',
  new StaleWhileRevalidate({
    cacheName: 'pages',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 7 * 24 * 60 * 60 })
    ]
  })
);

// 1. Teselas de mapa (CacheFirst, 500 tiles, 30 días)
registerRoute(
  ({ url }) => url.pathname.match(/\/\d+\/\d+\/\d+\.(png|jpg|jpeg|webp)$/),
  new CacheFirst({
    cacheName: 'map-tiles',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 500, maxAgeSeconds: 30 * 24 * 60 * 60 })
    ]
  })
);

// 2. POIs estáticos (CacheFirst, 100 archivos, 7 días)
registerRoute(
  ({ url }) => url.pathname.startsWith('/pois/'),
  new CacheFirst({
    cacheName: 'pois-static',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 7 * 24 * 60 * 60 })
    ]
  })
);

// 3. Rutas GPX/GeoJSON (NetworkFirst, 50 archivos, 30 días)
registerRoute(
  ({ url }) => url.pathname.match(/\.(gpx|geojson)$/),
  new NetworkFirst({
    cacheName: 'routes',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 30 * 24 * 60 * 60 })
    ]
  })
);

// 4. Datos de elevación (StaleWhileRevalidate, 100 archivos, 7 días)
registerRoute(
  ({ url }) => url.pathname.includes('elevation'),
  new StaleWhileRevalidate({
    cacheName: 'elevation',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 7 * 24 * 60 * 60 })
    ]
  })
);

// 5. Workers.dev (NetworkOnly, mantener existente)
registerRoute(
  ({ url }) => url.hostname.endsWith('workers.dev'),
  new NetworkOnly()
);

// 6. OpenStreetMap tiles (CacheFirst, 1000 tiles, 60 días)
registerRoute(
  ({ url }) => url.hostname.includes('openstreetmap.org') || url.hostname.includes('opencyclemap.org'),
  new CacheFirst({
    cacheName: 'osm-tiles',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 1000, maxAgeSeconds: 60 * 24 * 60 * 60 })
    ]
  })
);

// Activación inmediata
self.addEventListener('activate', (event) => {
  event.waitUntil(clientsClaim());
});