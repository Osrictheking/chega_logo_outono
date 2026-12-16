/* Atualize este identificador a cada nova publicação dos arquivos. */
const CACHE_NAME = "contador-outono-v2-20261216";
const BASE = new URL("./", self.location.href);
const FILES = [
  "index.html", "styles.css", "equinocio.js", "app.js", "manifest.json",
  "icon-192.png", "icon-512.png", "outono.webp"
].map(file => new URL(file, BASE).href);
const INDEX = new URL("index.html", BASE).href;

self.addEventListener("install", event => {
  // A instalação só termina depois que todos os recursos estiverem armazenados.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(FILES.map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key =>
      key !== CACHE_NAME && (key === "contador-cache" || key.startsWith("contador-outono-"))
    ).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== BASE.origin) return;

  if (event.request.mode === "navigate" && (url.pathname === BASE.pathname || url.pathname === new URL(INDEX).pathname)) {
    // Usa o mesmo conjunto versionado de HTML, CSS e JS; o navegador
    // procura automaticamente novas versões do próprio Service Worker.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(INDEX)) || fetch(event.request);
    })());
    return;
  }

  if (FILES.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(event.request)) || fetch(event.request);
    })());
  }
});
