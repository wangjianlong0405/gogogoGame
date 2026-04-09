/* 运行时缓存同站资源，断网时尽量从缓存返回 */
const CACHE = "gogogo-kids-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(["./", "./index.html", "./manifest.webmanifest", "./pwa-icon.svg"])
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      try {
        const res = await fetch(request);
        if (res.ok && request.url.startsWith(self.location.origin)) {
          cache.put(request, res.clone());
        }
        return res;
      } catch {
        const hit = await caches.match(request);
        if (hit) return hit;
        return caches.match("./index.html");
      }
    })
  );
});
