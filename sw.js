/* Offline copy of the game.
   Everything is served from one stamped cache, so a phone never mixes files from two versions.
   A new version downloads in the background and is used the next time the game opens.
   After changing any file run: node tools/stamp.mjs */
const VERSION = "df7bd684c8";
const FILES = [
  "./index.html",
  "./style.css",
  "./raftaar.webmanifest",
  "./src/art.js",
  "./src/audio.js",
  "./src/cars.js",
  "./src/data.js",
  "./src/endless.js",
  "./src/geo.js",
  "./src/ghost.js",
  "./src/input.js",
  "./src/main.js",
  "./src/models.js",
  "./src/modes.js",
  "./src/post.js",
  "./src/roads.js",
  "./src/sim.js",
  "./src/track.js",
  "./src/tracks.js",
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

/* Challenge links that older versions ignore or refuse: a kind of link, or a road, that came after them. When one of them
   has just been replaced under such a link, load the link again in the new version. */
const MISSED = {
  "69745be0f1": /#[ce]=/, "9ebfcb28bd": /#[ce]=/, "dda1fb27da": /#e=|#c=1\.(bandra|coastal|nh48|konkan|ghat|atal|samruddhi)\./,
  "f3ebae610a": /#e=|#c=1\.samruddhi\./, "894c0083d0": /#e=|#c=1\.samruddhi\./,
  "cb2128b29d": /#[ce]=1\.[0-9a-z]+\.(padmini|chhotu|sherpa|tashan|bijli)\./,
};
async function retry(keys) {
  for (const c of await self.clients.matchAll({ type: "window" }))
    /* Not awaited: the page load waits for this worker to finish activating, so waiting for it here would hang both. */
    if (keys.some(k => MISSED[k.slice(8)]?.test(c.url))) c.navigate("./?new" + c.url.slice(c.url.indexOf("#"))).catch(() => {});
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
