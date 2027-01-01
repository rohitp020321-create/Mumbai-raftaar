/* Offline copy of the game.
   Everything is served from one stamped cache, so a phone never mixes files from two versions.
   A new version downloads in the background and is used the next time the game opens.
   After changing any file run: node tools/stamp.mjs */
const VERSION = "894c0083d0";
const FILES = [
  "./index.html",
  "./style.css",
  "./raftaar.webmanifest",
  "./src/art.js",
  "./src/audio.js",
  "./src/data.js",
  "./src/geo.js",
  "./src/ghost.js",
  "./src/input.js",
  "./src/main.js",
  "./src/models.js",
  "./src/post.js",
  "./src/roads.js",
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

/* These two versions came before challenges, so they ignore a challenge link. When one of them has just been
   replaced under an open challenge link, load the link again in the new version. */
const NO_DUELS = ["raftaar-69745be0f1", "raftaar-9ebfcb28bd"];
async function retry(keys) {
  if (!keys.some(k => NO_DUELS.includes(k))) return;
  for (const c of await self.clients.matchAll({ type: "window" })) {
    const at = c.url.indexOf("#c=");
    /* Not awaited: the page load waits for this worker to finish activating, so waiting for it here would hang both. */
    if (at > 0) c.navigate("./?new" + c.url.slice(at)).catch(() => {});
  }
}

/* Clear our own old copies, and what the study app that came before the game left behind.
   Anything else belongs to other sites on the same github.io name. */
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => /^(raftaar|bench)-/.test(k) && k !== CACHE).map(k => caches.delete(k)))
    .then(() => self.clients.claim()).then(() => retry(keys))));
});

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const home = new URL("./", self.location).pathname;
  const key = url.pathname === home ? home + "index.html" : url.pathname;
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fetch(req)));
});
