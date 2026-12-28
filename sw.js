const CACHE = "vita-9940e22848";
const FILE = ["./","icona.png","manifest.webmanifest","assets/index-m3jmxC6n.js","assets/index-BKG4MyKY.css","assets/inter-cyrillic-ext-wght-normal-msQlbvh4.woff2","assets/inter-cyrillic-wght-normal-2agz58b6.woff2","assets/inter-greek-ext-wght-normal-B3KD7d9_.woff2","assets/inter-greek-wght-normal-Cya7PFu9.woff2","assets/inter-latin-ext-wght-normal-D1UEuuI2.woff2","assets/inter-latin-wght-normal-B-_oQOMI.woff2","assets/inter-vietnamese-wght-normal-DhWuCktV.woff2","assets/plus-jakarta-sans-latin-ext-wght-normal-DmpS2jIq.woff2","assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","assets/plus-jakarta-sans-vietnamese-wght-normal-qRpaaN48.woff2"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: "reload" })))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const vecchie = (await caches.keys()).filter((n) => n.startsWith("vita-") && n !== CACHE);
      await Promise.all(vecchie.map((n) => caches.delete(n)));
      await self.clients.claim();
      // c'era già una versione aperta: la si ricarica, così non resta sul telefono quella vecchia
      if (!vecchie.length) return;
      const pagine = await self.clients.matchAll({ type: "window" });
      pagine.forEach((p) => p.navigate(p.url).catch(() => {}));
    })()
  );
});
// Prima la rete, per avere subito gli aggiornamenti; se manca, la copia salvata.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    (async () => {
      const pagina = e.request.mode === "navigate";
      // la pagina si richiede sempre al sito: la memoria del browser la terrebbe ferma per 10 minuti
      const risposta = await (pagina ? fetch(e.request.url, { cache: "no-cache" }) : fetch(e.request)).catch(() => null);
      if (risposta?.ok) return risposta;
      const cache = await caches.open(CACHE);
      return (await cache.match(pagina ? "./" : e.request)) || risposta || Response.error();
    })()
  );
});
