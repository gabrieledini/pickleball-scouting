// Service worker minimo: solo per l'installabilita'. Nessuna cache, nessun fetch handler.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
