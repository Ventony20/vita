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
`,
      });
    },
  };
}

export default defineConfig({
  base: "./",
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [tanstackRouter({ target: "react", disableTypes: false }), react(), senzaRete()],
  build: { chunkSizeWarningLimit: 1200 },
});
