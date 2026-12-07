/* وقف — service worker: كل الأصول محلية وتشتغل أوفلاين */
const VERSION = "waqf-v1.2";

const CORE = [
  "./",
  "./index.html",
  "./about.html",
  "./css/app.css",
  "./js/app.js",
  "./js/screens.js",
  "./js/reader.js",
  "./js/card.js",
  "./js/more.js",
  "./js/waqf-settings.js",
  "./manifest.webmanifest",
  "./data/quran.json",
  "./data/fawaid.json",
  "./fonts/AmiriQuran.ttf",
  "./fonts/NotoNaskhArabic.ttf",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
    warm();
  })());
});

async function warm() {
  try {
    const cache = await caches.open(VERSION);
    const has = await cache.match("./data/tafsir.json");
    if (!has) await cache.add("./data/tafsir.json");
  } catch (e) { /* offline on first run: will retry next activate */ }
}

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "warm") warm();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match("./index.html", { ignoreSearch: true });
      if (hit) return hit;
      try {
        return await fetch(req);
      } catch (e) {
        return (await cache.match("./")) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const net = await fetch(req);
      if (net && net.status === 200 && net.type === "basic") {
        cache.put(req, net.clone());
      }
      return net;
    } catch (e) {
      return hit || Response.error();
    }
  })());
});
