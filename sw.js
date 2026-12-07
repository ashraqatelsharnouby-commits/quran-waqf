/* إهداء — service worker: كل الأصول محلية وتشتغل أوفلاين */
const VERSION = "hadya-v1.5";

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
  "./data/pages.json",
  "./data/mushaf.json",
  "./data/fawaid.json",
  "./fonts/AmiriQuran.ttf",
  "./fonts/NotoNaskhArabic.ttf",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

/* صفحات ثابتة مستقلة (مش شاشات التطبيق): تتقدّم على إنها هي،
   مش على index.html — قبل كده أي تنقّل كان بيرجّع التطبيق حتى لو الرابط about.html */
const STATIC_PAGES = ["./about.html"];

const SCOPE_PATH = new URL(self.registration.scope).pathname; // مثال: "/quran-waqf/"

/* يحوّل رابط التنقّل لمفتاح زي مفاتيح CORE، مثال: "./about.html" */
function toKey(url) {
  let p = url.pathname;
  if (p.indexOf(SCOPE_PATH) === 0) p = p.slice(SCOPE_PATH.length);
  p = p.replace(/^\/+/, "");
  if (p === "" || p.slice(-1) === "/") return "./" + p + "index.html";
  return "./" + p;
}

/* صفحة بدون إنترنت تُعرض بدل التطبيق لو الصفحة الثابتة مش متخزّنة */
const OFFLINE_PAGE = [
  '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  "<title>إهداء — بدون اتصال</title></head>",
  '<body style="font-family:system-ui,-apple-system,sans-serif;padding:28px;text-align:center;line-height:1.9">',
  "<h1>الصفحة دي محتاجة إنترنت</h1>",
  "<p>ارجعي افتحيها لما الاتصال يرجع. التطبيق نفسه شغال أوفلاين عادي.</p>",
  '<p><a href="./">رجوع للتطبيق</a></p>',
  "</body></html>"
].join("");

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
    /* نمسح النسخ القديمة بس لو النسخة الجديدة اتخزّنت فعلًا،
       عشان الأوفلاين ما يقعش لو التحميل الأول فشل */
    const cache = await caches.open(VERSION);
    const ready = await cache.match("./index.html");
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k !== VERSION && ready).map((k) => caches.delete(k))
    );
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

/* يرجّع من أي كاش متاح (الجديد أو نسخة قديمة لسه ما اتمسحتش) */
function fromCache(key) {
  return caches.match(key, { ignoreSearch: true });
}

async function handleNavigate(req, url) {
  const key = toKey(url);

  /* صفحة ثابتة: من الشبكة، ولو مفيش نت من الكاش بتاع الصفحة نفسها */
  if (STATIC_PAGES.indexOf(key) !== -1) {
    try {
      const net = await fetch(req);
      if (net && net.status === 200 && net.type === "basic") {
        const cache = await caches.open(VERSION);
        cache.put(key, net.clone());
      }
      return net;
    } catch (e) {
      const hit = await fromCache(key);
      if (hit) return hit;
      return new Response(OFFLINE_PAGE, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" }
      });
    }
  }

  /* أي تنقّل تاني: هيكل التطبيق (index.html)، الكاش الأول عشان الأوفلاين */
  const shell = await fromCache("./index.html");
  if (shell) return shell;
  try {
    const net = await fetch(req);
    if (net && net.status === 200 && net.type === "basic") {
      const cache = await caches.open(VERSION);
      cache.put("./index.html", net.clone());
    }
    return net;
  } catch (e) {
    return (await fromCache("./")) || Response.error();
  }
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
    event.respondWith(handleNavigate(req, url));
    return;
  }

  event.respondWith((async () => {
    const hit = await fromCache(req);
    if (hit) return hit;
    try {
      const net = await fetch(req);
      if (net && net.status === 200 && net.type === "basic") {
        const cache = await caches.open(VERSION);
        cache.put(req, net.clone());
      }
      return net;
    } catch (e) {
      return hit || Response.error();
    }
  })());
});
