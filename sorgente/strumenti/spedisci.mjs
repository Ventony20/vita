/**
 * Cifra un file "Vita-arrivi" per il telefono e lo mette tra gli aggiornamenti del sito.
 * Uso: node strumenti/spedisci.mjs <codice del telefono> <arrivi.json> <cartella del sito>
 */
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { leggiArrivi } from "../src/lib/arrivi.js";
import { cifra } from "../src/lib/cifra.js";

const [codice, origine, sito] = process.argv.slice(2);
const testo = readFileSync(origine, "utf8");
const arrivi = leggiArrivi(testo);
if (!arrivi) throw new Error("Il file non rispetta il formato Vita-arrivi: non spedisco niente.");

const posta = join(sito, "posta");
const indice = join(posta, "indice.json");
mkdirSync(posta, { recursive: true });
const { file } = existsSync(indice) ? JSON.parse(readFileSync(indice, "utf8")) : { file: [] };
const nome = `${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}.json`;
writeFileSync(join(posta, nome), await cifra(JSON.stringify(JSON.parse(testo)), codice, nome));
writeFileSync(indice, JSON.stringify({ file: [...file, nome] }));
console.log(`${nome}: ${arrivi.scadenze.length} scadenze, ${arrivi.visite.length} visite`);
