/* Offline copy of the game.
   Everything is served from one stamped cache, so a phone never mixes files from two versions.
   A new version downloads in the background and is used the next time the game opens.
   After changing any file run: node tools/stamp.mjs */
const VERSION = "d42fd720c9";
const FILES = [
  "./index.html",
  "./style.css",
  "./raftaar.webmanifest",
  "./src/art.js",
  "./src/audio.js",
  "./src/data.js",
  "./src/geo.js",
  "./src/input.js",
  "./src/main.js",
  "./src/models.js",
  "./src/sim.js",
  "./src/track.js",
  "./src/view.js",
  "./src/world.js",
  "./vendor/three.js",
  "./fonts/mukta-devanagari-400-normal.woff2",
  "./fonts/mukta-devanagari-700-normal.woff2",
  "./fonts/mukta-latin-400-normal.woff2",
  "./fonts/mukta-latin-700-normal.woff2",
  "./fonts/teko-devanagari-500-normal.woff2",
  "./fonts/teko-devanagari-700-normal.woff2",
  "./fonts/teko-latin-500-normal.woff2",
  "./fonts/teko-latin-700-normal.woff2",
  "./icons/raftaar-192.png",
];
const CACHE = "raftaar-" + VERSION;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

/* Clear our own old copies, and what the study app that used to live at this address left behind.
   Anything else belongs to other sites on the same github.io name. */
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => /^(raftaar|bench)-/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const home = new URL("./", self.location).pathname;
  const key = url.pathname === home ? home + "index.html" : url.pathname;
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fetch(req)));
});
