const CACHE = "vita-1c14906413";
const FILE = ["./","icona.png","manifest.webmanifest","assets/index-ZxM16MUa.js","assets/index-D4BPTxeD.css","assets/inter-cyrillic-ext-wght-normal-msQlbvh4.woff2","assets/inter-cyrillic-wght-normal-2agz58b6.woff2","assets/inter-greek-ext-wght-normal-B3KD7d9_.woff2","assets/inter-greek-wght-normal-Cya7PFu9.woff2","assets/inter-latin-ext-wght-normal-D1UEuuI2.woff2","assets/inter-latin-wght-normal-B-_oQOMI.woff2","assets/inter-vietnamese-wght-normal-DhWuCktV.woff2","assets/plus-jakarta-sans-latin-ext-wght-normal-DmpS2jIq.woff2","assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","assets/plus-jakarta-sans-vietnamese-wght-normal-qRpaaN48.woff2"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomi) => Promise.all(nomi.filter((n) => n.startsWith("vita-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});
// Prima la rete, per avere subito gli aggiornamenti; se manca, la copia salvata.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).catch(async () => {
      const cache = await caches.open(CACHE);
      const copia = await cache.match(e.request.mode === "navigate" ? "./" : e.request);
      return copia || Response.error();
    })
  );
});
