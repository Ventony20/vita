/**
 * Gli aggiornamenti passano da un sito pubblico: si chiudono con la chiave pubblica del telefono
 * e si aprono solo con quella privata, che dal telefono non esce. Funziona nel browser e in Node.
 * ECDH P-256 con chiave usa e getta, HKDF-SHA256, AES-256-GCM.
 */
const CURVA = { name: "ECDH", namedCurve: "P-256" };
const PREFISSO = "vita1.";
const BLOCCO = 8192;

const inTesto = (byte) => btoa(Array.from(new Uint8Array(byte), (b) => String.fromCharCode(b)).join(""));
const inByte = (testo) => Uint8Array.from(atob(testo), (c) => c.charCodeAt(0));
const perIndirizzo = (testo) => testo.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const daIndirizzo = (testo) => testo.replaceAll("-", "+").replaceAll("_", "/");

async function chiaveComune(privata, pubblica, effimera, nome, uso) {
  const segreto = await crypto.subtle.deriveBits({ name: "ECDH", public: pubblica }, privata, 256);
  const base = await crypto.subtle.importKey("raw", segreto, "HKDF", false, ["deriveKey"]);
  const parametri = { name: "HKDF", hash: "SHA-256", salt: effimera, info: new TextEncoder().encode(`vita-posta:${nome}`) };
  return crypto.subtle.deriveKey(parametri, base, { name: "AES-GCM", length: 256 }, false, [uso]);
}

/** Crea la coppia del telefono: `privata` si conserva, `codice` è la parte pubblica da dare a chi spedisce. */
export async function creaChiave() {
  const coppia = await crypto.subtle.generateKey(CURVA, true, ["deriveBits"]);
  const punto = await crypto.subtle.exportKey("raw", coppia.publicKey);
  return {
    privata: await crypto.subtle.exportKey("jwk", coppia.privateKey),
    codice: PREFISSO + perIndirizzo(inTesto(punto)),
  };
}

export async function cifra(testo, codice, nome) {
  if (!codice.startsWith(PREFISSO)) throw new Error("Codice del telefono non valido");
  const pubblica = await crypto.subtle.importKey("raw", inByte(daIndirizzo(codice.slice(PREFISSO.length))), CURVA, false, []);
  const coppia = await crypto.subtle.generateKey(CURVA, true, ["deriveBits"]);
  const effimera = new Uint8Array(await crypto.subtle.exportKey("raw", coppia.publicKey));
  const chiave = await chiaveComune(coppia.privateKey, pubblica, effimera, nome, "encrypt");
  // gli spazi in fondo al JSON non contano e nascondono quanto è lungo
  const pieno = new TextEncoder().encode(testo);
  const byte = new Uint8Array(Math.ceil(pieno.length / BLOCCO) * BLOCCO).fill(32);
  byte.set(pieno);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const chiuso = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, chiave, byte);
  return JSON.stringify({ versione: 1, effimera: inTesto(effimera), iv: inTesto(iv), dati: inTesto(chiuso) });
}

/** Lancia un errore se il file non è per questa chiave, è stato toccato o ha cambiato nome. */
export async function decifra(busta, privata, nome) {
  const { effimera, iv, dati } = JSON.parse(busta);
  const mia = await crypto.subtle.importKey("jwk", privata, CURVA, false, ["deriveBits"]);
  const byte = inByte(effimera);
  const sua = await crypto.subtle.importKey("raw", byte, CURVA, false, []);
  const chiave = await chiaveComune(mia, sua, byte, nome, "decrypt");
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: inByte(iv) }, chiave, inByte(dati)));
}
