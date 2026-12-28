// Service worker: app bisa dibuka tanpa internet setelah kunjungan pertama.
const CACHE = "panduan-sholat-v4";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Halaman: coba jaringan dulu supaya selalu terbaru, jatuh ke cache saat offline.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => {
      if (r.ok && !r.redirected && /\/(index\.html)?$/.test(url.pathname)) { const c = r.clone(); caches.open(CACHE).then(x => x.put("./index.html", c)); }
      return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  // Font Google dan file lokal: cache dulu, lalu simpan salinan dari jaringan.
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
      return r;
    })));
  }
});
