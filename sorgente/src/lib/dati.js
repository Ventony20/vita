import { toast } from "sonner";

/**
 * Archivio dell'app: tutto resta nel localStorage di questo telefono, niente va in rete.
 * Ha la stessa forma dell'archivio che l'app usava prima (filter, create, update, delete).
 */
const ENTITA = ["Scadenza", "Visita", "Veicolo", "Manutenzione", "Documento", "Contatto", "Misura", "Allenamento", "Saldo", "Titolo"];
const PREFISSO = "vita:";

/**
 * Anni di misure sono tante righe con gli stessi campi: si salvano come tabella, che occupa molto meno.
 * Prima riga i nomi, poi una riga al giorno: "data,passi,peso" / "2026-12-28,8123,72.4". L'id è la data.
 */
const inTabella = (righe) => {
  const campi = ["data", ...new Set(righe.flatMap((r) => Object.keys(r)).filter((k) => !["data", "id", "created_date"].includes(k)))];
  return [campi, ...righe.map((r) => campi.map((c) => r[c] ?? ""))].map((r) => r.join(",")).join("\n");
};
const daTabella = (testo) => {
  const [campi, ...righe] = testo.split("\n").map((r) => r.split(","));
  return righe.map((valori) => {
    const riga = { id: valori[0], data: valori[0] };
    for (let i = 1; i < campi.length; i += 1) if (valori[i]) riga[campi[i]] = Number(valori[i]);
    return riga;
  });
};

function leggi(entita) {
  const testo = localStorage.getItem(PREFISSO + entita);
  if (!testo) return [];
  if (testo.startsWith("data")) return daTabella(testo);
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
    localStorage.setItem(PREFISSO + entita, entita === "Misura" ? inTabella(righe) : JSON.stringify(righe));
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
export function aggiungiArrivi({ scadenze, visite = [], fuori = [], esatto = false }) {
  const visti = new Set(leggiVisti());
  const quanti = visti.size;
  const righe = leggi("Scadenza");
  const ora = new Date().toISOString();
  const vuota = { importo: 0, data_pagamento: "", ricorrenza: "Una tantum", fornitore: "", note: "" };
  const doppioni = [];
  let nuove = 0;
  let unite = 0;
  for (const v of scadenze) {
    if (visti.has(v.origine)) continue;
    visti.add(v.origine);
    // ogni voce assorbe al massimo un doppione per fonte
    const segno = (r) => `doppio:${fonte(v)}:${r.id}`;
    // un file "esatto" ha già tolto i propri doppioni: due importi uguali sono due spese
    const gemella = !esatto && righe.find((r) => stessoPagamento(r, v) && !visti.has(segno(r)));
    if (gemella) {
      visti.add(segno(gemella));
      const coppia = [fonte(gemella), fonte(v)].sort().join();
      if (coppia !== "Trade Republic,Wallet") {
        doppioni.push(v);
        continue;
      }
      // pagamento con la carta Trade Republic in Wallet: una spesa sola, e l'esercente lo dice Trade Republic
      const ritoccata = gemella.titolo !== (gemella.fornitore || "Pagamento Wallet");
      if (fonte(v) === "Trade Republic" && v.fornitore && !ritoccata) {
        const { titolo, fornitore, area, categoria } = v;
        Object.assign(gemella, { titolo, fornitore, area, categoria, note: `${gemella.note}\n${v.note}` });
        unite += 1;
      }
      continue;
    }
    // un negozio già classificato in passato tiene la sua area e categoria
    const nota = v.categoria === "Altro" && v.fornitore &&
      righe.findLast((r) => r.categoria !== "Altro" && r.fornitore?.toLowerCase() === v.fornitore.toLowerCase());
    righe.push({ ...vuota, ...v, ...(nota ? { area: nota.area, categoria: nota.categoria } : {}), id: crypto.randomUUID(), created_date: ora });
    nuove += 1;
  }
  const visiteNuove = visite.filter((v) => !visti.has(v.origine) && visti.add(v.origine));
  if (visiteNuove.length) {
    const vuotaVisita = { medico: "", struttura: "", prossima_data: "", esito: "", note: "" };
    scrivi("Visita", [...leggi("Visita"), ...visiteNuove.map((v) => ({ ...vuotaVisita, ...v, id: crypto.randomUUID(), created_date: ora }))]);
  }
  const escluse = fuori.filter((f) => !visti.has(`fuori:${f.origine}`) && visti.add(`fuori:${f.origine}`));
  if (nuove || unite) scrivi("Scadenza", righe);
  if (visti.size !== quanti) scrivi("visti", [...visti]);
  return { nuove: nuove + visiteNuove.length, unite, doppioni, escluse };
}

/** Un file fatto per Vita che questa versione non sa leggere: di solito l'app è rimasta indietro. */
export function eFilePerVita(testo) {
  try {
    return JSON.parse(testo)?.app === "Vita-arrivi";
  } catch {
    return false;
  }
}

/** Precisa voci già caricate, ma solo se hanno ancora la categoria con cui sono arrivate: quello che hai sistemato a mano resta. */
export function correggiArrivi({ correzioni = [] }) {
  const righe = leggi("Scadenza");
  let corrette = 0;
  for (const { prima = "Altro", ...nuova } of correzioni) {
    // `prima` è la categoria che la voce deve avere adesso: se l'hai già cambiata tu, resta la tua
    const riga = righe.find((r) => r.origine === nuova.origine && r.categoria === prima);
    if (!riga) continue;
    Object.assign(riga, nuova);
    corrette += 1;
  }
  if (corrette) scrivi("Scadenza", righe);
  return corrette;
}

/** Segna pagate le voci in attesa. La prova del pagamento conta come già vista, anche se l'avevi già segnata tu. */
export function saldaArrivi({ pagamenti = [] }) {
  if (!pagamenti.length) return 0;
  const righe = leggi("Scadenza");
  const visti = new Set(leggiVisti());
  let saldate = 0;
  for (const { origine, con, data } of pagamenti) {
    const riga = righe.find((r) => r.origine === origine);
    if (!riga) continue;
    visti.add(con);
    if (riga.stato === "Pagato") continue;
    Object.assign(riga, { stato: "Pagato", data_pagamento: data });
    saldate += 1;
  }
  if (saldate) scrivi("Scadenza", righe);
  scrivi("visti", [...visti]);
  return saldate;
}

/** Applica tutto quello che arriva, da un file o da un aggiornamento. Rifarlo non cambia nulla. */
export function applicaArrivi(arrivi) {
  const giorni = aggiungiMisure(arrivi.misure || []) + aggiungiInvestimenti(arrivi) + correggiArrivi(arrivi) + saldaArrivi(arrivi);
  return { ...aggiungiArrivi(arrivi), giorni };
}

/** Una riga al giorno: l'ultimo valore letto vince. Restituisce quanti giorni sono cambiati. */
export function aggiungiMisure(misure) {
  const giorni = new Map(leggi("Misura").map((riga) => [riga.data, riga]));
  const cambiati = new Set();
  // prima si riuniscono le letture dello stesso giorno: così riaprire il file non cambia nulla
  const letture = new Map();
  misure.forEach((misura) => letture.set(misura.data, { ...letture.get(misura.data), ...misura }));
  for (const misura of letture.values()) {
    const prima = giorni.get(misura.data) || { id: misura.data };
    if (Object.entries(misura).every(([k, v]) => prima[k] === v)) continue;
    giorni.set(misura.data, { ...prima, ...misura });
    cambiati.add(misura.data);
  }
  if (cambiati.size) scrivi("Misura", [...giorni.values()]);
  return cambiati.size;
}

/** I dati dell'app Salute. Restituisce quante righe sono nuove o cambiate. */
export const applicaSalute = ({ misure = [], allenamenti = [] }) => aggiungiMisure(misure) + aggiungiAllenamenti(allenamenti);

/** Riaprire lo stesso archivio non crea doppioni: conta l'ora di inizio. Restituisce quanti sono nuovi o cambiati. */
export function aggiungiAllenamenti(allenamenti) {
  const righe = new Map(leggi("Allenamento").map((r) => [r.origine, r]));
  let cambiati = 0;
  for (const a of allenamenti) {
    const prima = righe.get(a.origine);
    if (prima && Object.entries(a).every(([k, v]) => prima[k] === v)) continue;
    righe.set(a.origine, { id: a.origine, ...prima, ...a });
    cambiati += 1;
  }
  if (cambiati) scrivi("Allenamento", [...righe.values()]);
  return cambiati;
}

/** Saldi: uno per giorno. Titoli: uno per nome, con l'ultimo valore. Restituisce quante voci sono cambiate. */
export function aggiungiInvestimenti({ saldi = [], titoli = [] }) {
  const visti = new Set(leggiVisti());
  const unisci = (entita, nuove, chiave) => {
    const righe = leggi(entita);
    const daFare = nuove.filter((v) => !visti.has(v.origine) && visti.add(v.origine));
    for (const v of daFare) {
      const riga = righe.find((r) => String(r[chiave]).toLowerCase() === v[chiave].toLowerCase());
      if (riga) Object.assign(riga, v);
      else righe.push({ ...v, id: crypto.randomUUID(), created_date: new Date().toISOString() });
    }
    if (daFare.length) scrivi(entita, righe);
    return daFare.length;
  };
  const cambiate = unisci("Saldo", saldi, "data") + unisci("Titolo", titoli, "nome");
  if (cambiate) scrivi("visti", [...visti]);
  return cambiate;
}

/* --- aggiornamenti cifrati --- */
/** { privata, codice, letti: [nomi dei file già aperti], ultimo: giorno } oppure null se il telefono non è collegato. */
export function leggiCollegamento() {
  try {
    return JSON.parse(localStorage.getItem(PREFISSO + "collegamento"));
  } catch {
    return null;
  }
}
export const scriviCollegamento = (valore) => scrivi("collegamento", valore);

/* --- backup --- */
export const ultimoBackup = () => localStorage.getItem(PREFISSO + "backup") || "";
export const segnaBackup = (giorno) => localStorage.setItem(PREFISSO + "backup", giorno);
export const contaVoci = () =>
  ENTITA.reduce((totale, entita) => {
    try {
      return totale + leggi(entita).length;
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
    collegamento: leggiCollegamento(),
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
  // i backup più vecchi non hanno queste sezioni
  if (file?.dati && typeof file.dati === "object") ["Misura", "Allenamento", "Saldo", "Titolo"].forEach((e) => (file.dati[e] ??= []));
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
    collegamento: file.collegamento?.privata && Array.isArray(file.collegamento.letti) ? file.collegamento : null,
    dati: file.dati,
  };
}

export function ripristinaBackup(backup) {
  const prima = [...ENTITA, "visti", "collegamento"].map((entita) => [PREFISSO + entita, localStorage.getItem(PREFISSO + entita)]);
  try {
    ENTITA.forEach((entita) => scrivi(entita, backup.dati[entita]));
    scrivi("visti", backup.visti);
    // un backup di prima del collegamento: si tiene la chiave di adesso e si riaprono tutti gli aggiornamenti
    const mio = leggiCollegamento();
    if (backup.collegamento || mio) scriviCollegamento(backup.collegamento || { ...mio, letti: [] });
  } catch (errore) {
    // o tutto o niente: se manca spazio si torna ai dati di prima
    prima.forEach(([chiave]) => localStorage.removeItem(chiave));
    prima.forEach(([chiave, valore]) => valore !== null && localStorage.setItem(chiave, valore));
    throw errore;
  }
  if (backup.nome) scriviNome(backup.nome);
}
