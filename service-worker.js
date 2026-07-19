/**
 * service-worker.js - PWA Offline Support
 * مدينة الأرقام للأطفال
 * 
 * Strategy:
 * - Precache all app files on install
 * - Cache-first for app files
 * - Runtime cache for Google Fonts
 * - Offline-ready after first load
 */

const CACHE_NAME = 'numbers-city-v5';
const FONTS_CACHE = 'google-fonts-v1';

// Files to precache on install
const APP_FILES = [
  './',
  './index.html',
  './css/style.css',
  './js/audio.js',
  './js/ui.js',
  './js/levels.js',
  './js/settings.js',
  './js/main.js',
  './js/games/game-recognize.js',
  './js/games/game-count.js',
  './js/games/game-match.js',
  './js/games/game-order.js',
  './js/games/game-missing.js',
  './js/games/game-trace.js',
  './js/games/game-balloon.js',
  './js/games/game-hidden.js',
  './js/games/game-piano.js',
  './js/games/game-feed.js',
  './js/games/game-challenge.js',
  './manifest.json',
  './assets/icons/icon-192.svg',
  './assets/icons/icon-512.svg'
];

// Install: precache all app files
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Precaching app files');
        return cache.addAll(APP_FILES);
      })
      .then(() => {
        console.log('[SW] Installed successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[SW] Installation failed:', error);
      })
  );
});

// Activate: clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME && cacheName !== FONTS_CACHE) {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[SW] Activated successfully');
        return self.clients.claim();
      })
  );
});

// Fetch: cache-first strategy
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Handle Google Fonts requests (runtime cache)
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS_CACHE).then((cache) => {
        return cache.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(request).then((response) => {
            // Only cache successful responses
            if (response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          });
        });
      })
    );
    return;
  }

  // Handle app files (cache-first)
  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request).then((response) => {
          // Don't cache non-GET requests or error responses
          if (request.method !== 'GET' || !response.ok) {
            return response;
          }
          // Cache the response for future use
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
          return response;
        });
      })
      .catch(() => {
        // If both cache and network fail, return offline page
        if (request.destination === 'document') {
          return caches.match('./index.html');
        }
      })
  );
});

// Message handler for cache updates
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
