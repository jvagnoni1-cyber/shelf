// App caches are disposable. Collection data lives in localStorage and is never cleared here.
const CACHE_NAME = "shelf-app-v12.51";
const LOGO_CACHE = "shelf-logos-v1";
const APP_SHELL = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "APPLY_UPDATE") self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith("shelf-app-") && key !== CACHE_NAME).map((key) => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Film logos for the spines: kept across app updates so shelves work offline.
  if (url.pathname === "/api/logo" && !url.searchParams.has("status")) {
    event.respondWith(caches.open(LOGO_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) event.waitUntil(cache.put(request, response.clone()));
      return response;
    }));
    return;
  }
  // News: the latest when online, the last copy offline.
  if (url.pathname === "/api/news") {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put("/api/news", copy)));
      }
      return response;
    }).catch(async () => (await caches.match("/api/news")) || Response.error()));
    return;
  }
  // Never cache API, authentication, or React server-component responses.
  if (url.pathname.startsWith("/api/") || request.headers.has("rsc") || url.searchParams.has("_rsc")) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok && response.headers.get("content-type")?.includes("text/html")) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put("/", copy)));
      }
      return response;
    }).catch(async () => (await caches.match("/")) || Response.error()));
    return;
  }
  // Cast, crew and poster lists change with each release: network first, cached copy offline.
  if (url.pathname.startsWith("/data/")) {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
      }
      return response;
    }).catch(async () => (await caches.match(request)) || Response.error()));
    return;
  }
  // Immutable build assets, icons and content-named posters belong in the offline asset cache.
  if (!/\.(js|css|png|jpg|webp|svg|woff2?|wasm)$/.test(url.pathname) || url.pathname === "/sw.js") return;
  event.respondWith(caches.match(request).then(async (cached) => {
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
    }
    return response;
  }));
});
