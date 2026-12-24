// Pixel Gym: service worker (funciona sin conexión y recibe las notificaciones push).
// Si cambiás archivos de la app, subí el número de VERSION para que los celulares se actualicen.
const VERSION = "pixelgym-v6";
const FILES = [
  "./", "index.html", "app.css", "manifest.webmanifest",
  "fonts/fonts.css", "fonts/pixelify-sans.woff2", "fonts/press-start-2p.woff2",
  "js/app.js", "js/boxing.js", "js/data.js", "js/fast.js", "js/logic.js", "js/pixel.js", "js/push.js", "js/store.js", "js/ui.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Primero lo guardado (rápido y sin conexión); las actualizaciones llegan con una VERSION nueva.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(caches.match("index.html").then(r => r || fetch(req)).catch(() => fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});

// ---------- push ----------
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  const title = d.title || "Pixel Gym";
  // iOS exige mostrar una notificación por cada push recibido.
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "Tenés novedades en Pixel Gym.",
    icon: "icons/icon-192.png", badge: "icons/icon-192.png",
    tag: d.tag || "pixelgym", data: { url: d.url || "./" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.registration.scope)) { return c.focus().then(w => (w && "navigate" in w ? w.navigate(url) : w)).catch(() => self.clients.openWindow(url)); }
    return self.clients.openWindow(url);
  }));
});
