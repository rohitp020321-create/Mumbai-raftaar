/* Sem III Study Bench — offline shell */
const CACHE = "bench-9817f57354";
const ASSETS = [
  "./", "./index.html", "./manifest.webmanifest", "./favicon.png",
  "./icons/icon-192.png", "./icons/icon-512.png",
  "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Navigations: network first so a new deploy is picked up, cache as the fallback.
   Everything else: cache first. Google fonts are cached opportunistically. */
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put("./index.html", c)); return r; })
        .catch(() => caches.match("./index.html").then(r => r || caches.match("./")))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && r.status === 200 && (r.type === "basic" || r.type === "cors")) {
        const c = r.clone();
        caches.open(CACHE).then(k => k.put(req, c));
      }
      return r;
    }).catch(() => caches.match("./index.html")))
  );
});
