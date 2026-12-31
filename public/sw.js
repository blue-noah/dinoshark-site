// The game used to live at this address and left its service worker here. This one takes its
// place, throws away the old copies and leaves. The game has its own, under /play/.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        for (const request of await cache.keys()) {
          if (!new URL(request.url).pathname.startsWith('/play/')) await cache.delete(request);
        }
      }
      await self.registration.unregister();
    })()
  );
});
