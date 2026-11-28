// Service worker: app boleh dibuka tanpa internet. API sendiri tidak di-cache.
const V = "jk-v11";
const SHELL = ["./", "index.html", "css/app.css?v=10", "js/app.js?v=11", "js/core.js", "js/data.js", "js/api.js", "js/i18n.js", "js/docs.js", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin === location.origin && u.pathname.includes("/api/")) return; // data sentiasa dari rangkaian
  const isStatic = u.origin === location.origin || /cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host);
  const isTile = /tile\.openstreetmap\.org/.test(u.host);
  if (!isStatic && !isTile) return;
  if (u.origin === location.origin) { // rangkaian dahulu, fallback cache
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
  } else { // CDN & jubin peta: cache dahulu
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok || res.type === "opaque") { const c = res.clone(); caches.open(isTile ? V + "-tiles" : V).then(x => x.put(e.request, c)); } return res; })));
  }
});
