import { toast } from "sonner";
import { AREE, CATEGORIE, RICORRENZE } from "@/lib/vita";

/**
 * Archivio dell'app: tutto resta nel localStorage di questo telefono, niente va in rete.
 * Ha la stessa forma dell'archivio che l'app usava prima (filter, create, update, delete).
 */
const ENTITA = ["Scadenza", "Visita", "Veicolo", "Manutenzione", "Documento", "Contatto"];
const PREFISSO = "vita:";

function leggi(entita) {
  const testo = localStorage.getItem(PREFISSO + entita);
  if (!testo) return [];
  try {
    const righe = JSON.parse(testo);
    if (Array.isArray(righe)) return righe;
  } catch {
    // gestito sotto: non si sovrascrive mai un archivio illeggibile
  }
  const messaggio = "I dati salvati non si leggono. Ripristina un backup da Altro.";
  toast.error(messaggio, { id: "illeggibili" });
  throw new Error(messaggio);
}

function scrivi(entita, righe) {
  try {
    localStorage.setItem(PREFISSO + entita, JSON.stringify(righe));
  } catch (errore) {
    toast.error("Spazio sul telefono finito: modifica non salvata. Fai subito un backup.");
    throw errore;
  }
}

function ordina(righe, sort) {
  const verso = sort.startsWith("-") ? -1 : 1;
  const campo = sort.replace(/^-/, "");
  return [...righe].sort((a, b) => verso * String(a[campo] ?? "").localeCompare(String(b[campo] ?? "")));
}

const archivio = (entita) => ({
  async filter(query = {}, { sort = "-created_date" } = {}) {
    const righe = leggi(entita).filter((riga) => Object.entries(query).every(([k, v]) => riga[k] === v));
    return { items: ordina(righe, sort) };
  },
  async create(valori) {
    const riga = { ...valori, id: crypto.randomUUID(), created_date: new Date().toISOString() };
    scrivi(entita, [...leggi(entita), riga]);
    // chiede al telefono di non cancellare questi dati per fare spazio
    navigator.storage?.persist?.();
    return riga;
  },
  async update(id, valori) {
    scrivi(entita, leggi(entita).map((riga) => (riga.id === id ? { ...riga, ...valori, id } : riga)));
  },
  async delete(id) {
    scrivi(entita, leggi(entita).filter((riga) => riga.id !== id));
  },
});

export const dati = Object.fromEntries(ENTITA.map((entita) => [entita, archivio(entita)]));

/* --- nome mostrato nel saluto --- */
export const leggiNome = () => localStorage.getItem(PREFISSO + "nome") || "";
export const scriviNome = (nome) => localStorage.setItem(PREFISSO + "nome", nome.trim());

/* --- voci riconosciute da email e documenti --- */
const leggiVisti = () => {
  try {
    const visti = JSON.parse(localStorage.getItem(PREFISSO + "visti") || "[]");
    return Array.isArray(visti) ? visti : [];
  } catch {
    return [];
  }
};

const CAMPI_SCADENZA = {
  titolo: "string", area: "string", categoria: "string", importo: "number", data_scadenza: "string", stato: "string",
  data_pagamento: "string", ricorrenza: "string", fornitore: "string", note: "string",
};
const DATA = /^\d{4}-\d\d-\d\d$/;

/** Restituisce le scadenze di un file "Vita-arrivi", o null se anche una sola voce non è valida. */
export function leggiArrivi(testo) {
  let file;
  try {
    file = JSON.parse(testo);
  } catch {
    return null;
  }
  if (file?.app !== "Vita-arrivi" || !Array.isArray(file.scadenze)) return null;
  const valide = file.scadenze.every(
    (v) =>
      v && typeof v.origine === "string" && v.origine && v.titolo && DATA.test(v.data_scadenza) &&
      (!v.data_pagamento || DATA.test(v.data_pagamento)) &&
      ["Da pagare", "Pagato"].includes(v.stato) && AREE.includes(v.area) && CATEGORIE.includes(v.categoria) &&
      (v.ricorrenza === undefined || RICORRENZE.includes(v.ricorrenza)) &&
      Object.entries(v).every(([k, x]) => k === "origine" || (typeof x === CAMPI_SCADENZA[k] && !Number.isNaN(x)))
  );
  return valide ? file.scadenze : null;
}

const fonte = (voce) => (voce.origine ? voce.origine.split(":")[0] : "a mano");
const minuti = (voce) => {
  const m = String(voce.origine || "").match(/^[^:]+:(\d{4}-\d\d-\d\dT\d\d:\d\d)\|/);
  return m ? Date.parse(`${m[1]}Z`) / 60000 : null;
};

/** Lo stesso pagamento raccontato da due fonti: uguale importo, a 10 minuti se si sa l'ora, altrimenti a un giorno. */
function stessoPagamento(a, b) {
  if (a.stato !== "Pagato" || b.stato !== "Pagato" || !a.importo || a.importo !== b.importo || fonte(a) === fonte(b)) return false;
  const [ma, mb] = [minuti(a), minuti(b)];
  if (ma !== null && mb !== null) return Math.abs(ma - mb) <= 10;
  const giorno = (v) => Date.parse(v.data_pagamento || v.data_scadenza) / 86400000;
  return Math.abs(giorno(a) - giorno(b)) <= 1;
}

/**
 * Aggiunge solo le voci mai viste: una già arrivata non torna, nemmeno se è stata eliminata.
 * `fuori` sono le notifiche che non sono spese: si segnalano una volta sola.
 */
export function aggiungiArrivi(scadenze, fuori = []) {
  const visti = new Set(leggiVisti());
  const righe = leggi("Scadenza");
  const ora = new Date().toISOString();
  const vuota = { importo: 0, data_pagamento: "", ricorrenza: "Una tantum", fornitore: "", note: "" };
  const doppioni = [];
  let nuove = 0;
  for (const v of scadenze) {
    if (visti.has(v.origine)) continue;
    visti.add(v.origine);
    // ogni voce assorbe al massimo un doppione per fonte
    const segno = (r) => `doppio:${fonte(v)}:${r.id}`;
    const gemella = righe.find((r) => stessoPagamento(r, v) && !visti.has(segno(r)));
    if (gemella) {
      visti.add(segno(gemella));
      doppioni.push(v);
      continue;
    }
    righe.push({ ...vuota, ...v, id: crypto.randomUUID(), created_date: ora });
    nuove += 1;
  }
  const escluse = fuori.filter((f) => !visti.has(`fuori:${f.origine}`) && visti.add(`fuori:${f.origine}`));
  if (nuove) scrivi("Scadenza", righe);
  if (nuove || doppioni.length || escluse.length) scrivi("visti", [...visti]);
  return { nuove, doppioni, escluse };
}

/* --- backup --- */
export const ultimoBackup = () => localStorage.getItem(PREFISSO + "backup") || "";
export const segnaBackup = (giorno) => localStorage.setItem(PREFISSO + "backup", giorno);
export const contaVoci = () =>
  ENTITA.reduce((totale, entita) => {
    try {
      return totale + JSON.parse(localStorage.getItem(PREFISSO + entita) || "[]").length;
    } catch {
      return totale;
    }
  }, 0);

export function creaBackup(giorno) {
  return JSON.stringify({
    app: "Vita",
    versione: 1,
    creato: giorno,
    nome: leggiNome(),
    visti: leggiVisti(),
    dati: Object.fromEntries(ENTITA.map((entita) => [entita, leggi(entita)])),
  });
}

/** Controlla il file per intero prima di toccare qualsiasi cosa. Restituisce null se non è un backup valido. */
export function leggiBackup(testo) {
  let file;
  try {
    file = JSON.parse(testo);
  } catch {
    return null;
  }
  const semplice = (v) => v === null || ["string", "number", "boolean"].includes(typeof v);
  const valido =
    file?.app === "Vita" &&
    file.dati &&
    ENTITA.every(
      (entita) =>
        Array.isArray(file.dati[entita]) &&
        file.dati[entita].every((r) => r && typeof r === "object" && typeof r.id === "string" && Object.values(r).every(semplice))
    );
  if (!valido) return null;
  return {
    creato: /^\d{4}-\d\d-\d\d$/.test(file.creato) ? file.creato : "",
    nome: typeof file.nome === "string" ? file.nome : "",
    visti: Array.isArray(file.visti) ? file.visti.filter((v) => typeof v === "string") : [],
    voci: ENTITA.reduce((totale, entita) => totale + file.dati[entita].length, 0),
    dati: file.dati,
  };
}

export function ripristinaBackup(backup) {
  const prima = [...ENTITA, "visti"].map((entita) => [PREFISSO + entita, localStorage.getItem(PREFISSO + entita)]);
  try {
    ENTITA.forEach((entita) => scrivi(entita, backup.dati[entita]));
    scrivi("visti", backup.visti);
  } catch (errore) {
    // o tutto o niente: se manca spazio si torna ai dati di prima
    prima.forEach(([chiave]) => localStorage.removeItem(chiave));
    prima.forEach(([chiave, valore]) => valore !== null && localStorage.setItem(chiave, valore));
    throw errore;
  }
  if (backup.nome) scriviNome(backup.nome);
}
