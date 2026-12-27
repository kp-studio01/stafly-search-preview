// a helper of a few lines, to compare with (../comeback.js)
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open('plain').then((c) => c.add('./'))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => { if (e.request.mode === 'navigate') e.respondWith(caches.match('./', { ignoreSearch: true }).then((r) => r || fetch(e.request))); });
