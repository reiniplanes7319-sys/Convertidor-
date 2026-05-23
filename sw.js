// Nombre de la caché (incrementa la versión si cambias los recursos)
const CACHE_NAME = 'redimensionador-pro-v5';

// Recursos que se cachean durante la instalación
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-512.png',
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@latest',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/FileSaver.js/2.0.5/FileSaver.min.js'
];

// Instalación: guarda los recursos y activa el SW inmediatamente
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
      .then(() => self.skipWaiting())
  );
});

// Activación: elimina cachés antiguas y toma control de las páginas abiertas
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

// Estrategia: cache first para recursos estáticos, fallback a red
self.addEventListener('fetch', event => {
  const url = event.request.url;
  
  // No cachear imágenes subidas por el usuario (blob o data)
  if (url.startsWith('blob:') || url.startsWith('data:')) {
    return fetch(event.request);
  }
  
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Guardar en caché solo respuestas exitosas y de tipo GET
        if (response && response.status === 200 && event.request.method === 'GET') {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
        }
        return response;
      });
    }).catch(() => new Response('Sin conexión a internet', { status: 404 }))
  );
});