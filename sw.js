const CACHE_NAME = 'kev-fusion-2026-v1';
const OFFLINE_URL = '/index.html';
const DATA_CACHE = 'kev-data-v1';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/admin.html',
  '/styles.css',
  '/app.js',
  '/data.js',
  '/manifest.json'
];

// Installation — mise en cache des ressources critiques
self.addEventListener('install', (event) => {
  console.log('[SW] Installation');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS);
    })
  );
  self.skipWaiting();
});

// Activation — purge anciens caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activation');
  event.waitUntil(
    caches.keys().then((names) => {
      return Promise.all(
        names.filter((name) => name !== CACHE_NAME && name !== DATA_CACHE)
             .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Interception des requêtes — Cache First, puis Network
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, clone);
          });
        }
        return response;
      }).catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match(OFFLINE_URL);
        }
      });

      return cached || fetchPromise;
    })
  );
});

// Purge cache au lancement
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PURGE_CACHE') {
    caches.delete(CACHE_NAME).then(() => {
      console.log('[SW] Cache purgé');
      return caches.open(CACHE_NAME);
    }).then((cache) => cache.addAll(PRECACHE_URLS));
  }
  if (event.data && event.data.type === 'UPDATE_DATA') {
    caches.open(DATA_CACHE).then((cache) => {
      cache.put('/data/latest.json', new Response(JSON.stringify(event.data.payload)));
    });
  }
});

// Background Sync pour MAJ auto tous les 30 jours
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'auto-update-30d') {
    event.waitUntil(checkForUpdates());
  }
});

async function checkForUpdates() {
  console.log('[SW] Vérification MAJ auto 30j');
  // Logique de vérification distante
}
