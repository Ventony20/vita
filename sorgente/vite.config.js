import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Scrive sw.js con l'elenco dei file della build: l'app si apre anche senza rete, già dalla prima volta. */
function senzaRete() {
  return {
    name: "senza-rete",
    generateBundle(_, bundle) {
      const file = ["./", "icona.png", "manifest.webmanifest", ...Object.keys(bundle).filter((f) => f !== "index.html")];
      const versione = createHash("sha256").update(Object.keys(bundle).sort().join()).digest("hex").slice(0, 10);
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: `const CACHE = "vita-${versione}";
const FILE = ${JSON.stringify(file)};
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
`,
      });
    },
  };
}

const versione = new Date().toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default defineConfig({
  define: { __VERSIONE__: JSON.stringify(versione) },
  base: "./",
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [tanstackRouter({ target: "react", disableTypes: false }), react(), senzaRete()],
  build: { chunkSizeWarningLimit: 1200 },
});
