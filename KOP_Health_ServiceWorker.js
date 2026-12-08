const CACHE_NAME = "kop-health-os-v10";
const ASSETS = [
  "./",
  "./index.html",
  "./KOP_Health_ServiceWorker.js",
  "./KOP_Health_Manifest.webmanifest",
  "./KOP_Health_Icon_180.png",
  "./KOP_Health_Icon.png",
  "./KOP_Health_Icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedPage = await cache.match("./index.html");
      const networkUpdate = fetch(event.request)
        .then(async response => {
          if (response && response.ok) await cache.put("./index.html", response.clone());
          return response;
        })
        .catch(() => null);
      event.waitUntil(networkUpdate);
      if (!cachedPage) return (await networkUpdate) || Response.error();
      return Promise.race([
        networkUpdate.then(response => response || cachedPage),
        new Promise(resolve => setTimeout(() => resolve(cachedPage), 1800))
      ]);
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);
    const networkUpdate = fetch(event.request)
      .then(response => {
        if (response && response.ok) cache.put(event.request, response.clone());
        return response;
      })
      .catch(() => null);
    event.waitUntil(networkUpdate);
    return cached || (await networkUpdate) || Response.error();
  })());
});
