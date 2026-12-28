import { MISURE, convertiMisura, valido } from "@/lib/salute";
import { suggerisci } from "@/lib/suggerisci";

/**
 * Legge il file di testo che Comandi Rapidi riempie a ogni notifica di pagamento. Ogni notifica è un blocco:
 *
 *   Vita Wallet            (oppure Vita Trade Republic, Vita PayPal, Vita e il nome di un'altra app)
 *   28 dic 2026, 17:39     (la data corrente)
 *   titolo
 *   sottotitolo
 *   corpo
 *
 * Il blocco "Vita Salute" porta invece i dati dell'app Salute, una misura per riga: Passi 8.123, Peso 72,4 kg, Sonno 7:32.
 * I nomi accettati sono in salute.js. Una misura può anche avere un elenco: il nome da solo su una riga,
 * poi tutte le date e tutti i valori, uno per riga (è ciò che Comandi Rapidi scrive per più giorni).
 */
// la riga dopo deve essere la data: così un negozio che si chiama "Vita qualcosa" non apre un blocco
// (per la Salute basta il nome di una misura: le date stanno negli elenchi)
const perRegex = (testo) => testo.replace(/[+.*?()[\]\\]/g, "\\$&");
const NOMI_MISURE = MISURE.flatMap((m) => m.parole).map(perRegex).join("|");
const INIZIO = new RegExp(String.raw`^[ \t]*vita ([^\n:|]{2,30}?)[ \t]*\n(?=[^\n]*\b20\d\d\b|[ \t]*(?:${NOMI_MISURE})[ \t:]*(?:\d|\n))`, "im");
const nomeFonte = (nome) => (/^wallet+$/i.test(nome) ? "Wallet" : /^trade republic$/i.test(nome) ? "Trade Republic" : nome);
// in italiano e in inglese: Comandi Rapidi scrive la data nella lingua del telefono
const MESI = {
  gen: 1, feb: 2, mar: 3, apr: 4, mag: 5, giu: 6, lug: 7, ago: 8, set: 9, ott: 10, nov: 11, dic: 12,
  jan: 1, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, dec: 12,
};

const NUMERO = String.raw`\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
const IMPORTO = new RegExp(String.raw`(?:€|\bEUR)\s*[-−]?\s*(${NUMERO})(?!\d)|(?<![\d.,])(${NUMERO})\s*(?:€|EUR\b|euro\b)`, "i");

// Entrate, investimenti e pagamenti non riusciti: non sono spese.
const NON_SPESA =
  /ricevut|accredit|interess[ie]\b|dividend|rimbors|saveback|round ?up|arrotondament|\bordine\b|piano di accumulo|\bpac\b|\bazioni\b|\betf\b|vendut|vendita|deposit|rifiutat|negat[oa]\b|non riuscit|fallit|declined|refund|received|\binterest\b|cashback|\border\b|savings plan|\bshares\b|\bsold\b|failed/i;

const due = (n) => String(n).padStart(2, "0");

function leggiData(riga) {
  let anno, mese, giorno;
  let m = riga.match(/(\d{4})-(\d\d)-(\d\d)/);
  if (m) [, anno, mese, giorno] = m;
  else if ((m = riga.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{4}|\d{2})\b/))) [, giorno, mese, anno] = m;
  else if ((m = riga.toLowerCase().match(/(\d{1,2}) ([a-z]{3})[a-z]*\.? (\d{4})/))) {
    [, giorno, , anno] = m;
    mese = MESI[m[2]];
  } else if ((m = riga.toLowerCase().match(/([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/))) {
    [, , giorno, anno] = m;
    mese = MESI[m[1]];
  } else return null;
  if (String(anno).length === 2) anno = `20${anno}`;
  const data = `${anno}-${due(mese)}-${due(giorno)}`;
  const prova = new Date(`${data}T12:00:00Z`);
  if (Number.isNaN(prova.getTime()) || prova.toISOString().slice(0, 10) !== data) return null;
  const ora = riga.slice(m.index + m[0].length).match(/(\d{1,2})[:.](\d\d)(?:[:.]\d\d)?\s*([ap])?/i);
  if (!ora) return { data, ora: "" };
  const ore = ora[3] ? (Number(ora[1]) % 12) + (ora[3].toLowerCase() === "p" ? 12 : 0) : ora[1];
  return { data, ora: `${due(ore)}:${ora[2]}` };
}

function leggiImporto(testo) {
  const m = testo.match(IMPORTO);
  if (!m) return 0;
  let numero = (m[1] || m[2]).replace(/\s/g, "");
  const decimali = numero.match(/[.,](\d{1,2})$/);
  numero = decimali ? `${numero.slice(0, decimali.index).replace(/[.,]/g, "")}.${decimali[1]}` : numero.replace(/[.,]/g, "");
  return Number(numero);
}

function leggiNegozio(fonte, righe) {
  const senzaImporto = righe.filter((r) => r && !leggiImporto(r) && r.toLowerCase() !== fonte.toLowerCase());
  if (fonte === "Wallet") return senzaImporto[1] || senzaImporto[0] || "";
  const frase = righe.find((r) => leggiImporto(r)) || "";
  const dopo = frase.replace(IMPORTO, " ").match(/\s(?:presso|da|a|at|bei|su)\s+(\S.*?)(?:\s+(?:con|è|il|del|with|on|was)\s.*)?[.!]?\s*$/i);
  const altra = senzaImporto.find((r) => !/pagament|carta|transazion|payment|card/i.test(r));
  return dopo?.[1].trim() || altra || "";
}

const PAROLE = MISURE.flatMap((misura) => misura.parole.map((parola) => ({ parola, misura }))).sort((a, b) => b.parola.length - a.parola.length);

/** Il numero scritto dal telefono, con punti e virgole all'italiana o all'inglese. */
function leggiNumero(testo, misura) {
  const migliaia = Number(testo.replace(/[.,]/g, ""));
  if (!misura.decimali && /^\d{1,3}([.,]\d{3})+$/.test(testo) && migliaia <= misura.max) return migliaia;
  const taglio = Math.max(testo.lastIndexOf("."), testo.lastIndexOf(","));
  return taglio < 0 ? Number(testo) : Number(`${testo.slice(0, taglio).replace(/[.,]/g, "")}.${testo.slice(taglio + 1)}`);
}

/** "7:32", "7 h 32 min", "7,5 h", "452 min" o solo "452": sempre in minuti. */
function leggiDurata(testo, misura) {
  const orologio = testo.match(/^(\d{1,2}):(\d\d)/);
  if (orologio) return Number(orologio[1]) * 60 + Number(orologio[2]);
  const ore = testo.match(/^(\d+(?:[.,]\d+)?)\s*(?:h|hr|hrs|hours?|or[ae])\b\D*(\d+)?/i);
  if (ore) return Number(ore[1].replace(",", ".")) * 60 + Number(ore[2] || 0);
  return leggiNumero(testo.match(/^\d[\d.,]*\d|^\d/)[0], misura);
}

const misuraDella = (minuscola) =>
  PAROLE.find(({ parola }) => minuscola.startsWith(parola) && !/^[\p{L}\p{N}]/u.test(minuscola.slice(parola.length)));

function leggiValore(misura, testo) {
  const [, cifre, unita] = testo.match(/^(\d[\d.,]*\d|\d)\s*([\p{L}°]*)/u);
  return misura.durata ? valido(misura, leggiDurata(testo, misura)) : convertiMisura(misura, leggiNumero(cifre, misura), unita);
}

/** Date e valori nello stesso ordine. Null se non si accoppiano. */
function leggiElenco({ misura, date, valori }, data) {
  const giorni = date.length ? date : valori.length === 1 && data ? [data] : [];
  if (!valori.length || giorni.length !== valori.length) return null;
  // più valori nello stesso giorno: iPhone e Apple Watch contano gli stessi passi, sommarli darebbe il falso
  if (misura.tipo === "somma" && new Set(giorni).size < giorni.length) return null;
  const perGiorno = new Map();
  valori.forEach((testo, i) => {
    const v = leggiValore(misura, testo);
    if (v !== null) perGiorno.set(giorni[i], [...(perGiorno.get(giorni[i]) || []), v]);
  });
  return [...perGiorno].map(([giorno, v]) => ({
    data: giorno,
    [misura.campo]: misura.tipo === "ultimo" ? v.at(-1) : valido(misura, v.reduce((t, x) => t + x, 0) / v.length),
  }));
}

/** I dati di un blocco "Vita Salute": { misure, incomplete }, dove incomplete sono i nomi che non si sono potuti leggere. */
function leggiMisure(righe, data) {
  const misure = [];
  const elenchi = [];
  let aperto = null;
  for (const riga of righe.filter(Boolean)) {
    const trovata = misuraDella(riga.toLowerCase());
    if (trovata) {
      // dopo il nome può esserci solo il valore: "Battito qualcosa 5" non è una misura che conosciamo
      const valore = riga.slice(trovata.parola.length).match(/^[^\p{L}\d]*(\d.*)$/u)?.[1];
      const v = valore && data ? leggiValore(trovata.misura, valore) : null;
      if (v !== null) misure.push({ data, [trovata.misura.campo]: v });
      aperto = valore ? null : { misura: trovata.misura, date: [], valori: [] };
      if (aperto) elenchi.push(aperto);
      continue;
    }
    const giorno = leggiData(riga);
    if (giorno) aperto?.date.push(giorno.data);
    else if (/^\d/.test(riga)) aperto?.valori.push(riga);
    else aperto = null;
  }
  const incomplete = [];
  for (const elenco of elenchi) {
    const lette = leggiElenco(elenco, data);
    if (lette) misure.push(...lette);
    else if (elenco.date.length || elenco.valori.length) incomplete.push(elenco.misura.nome);
  }
  return { misure, incomplete };
}

/** Restituisce { scadenze, fuori, misure, incomplete }, o null se il testo non viene dall'automazione. */
export function leggiNotifiche(testo) {
  const pezzi = testo.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(INIZIO);
  if (pezzi.length < 3) return null;
  const scadenze = [];
  const fuori = [];
  const misure = [];
  const incomplete = [];
  const ripetute = new Map();
  for (let i = 1; i < pezzi.length; i += 2) {
    const fonte = nomeFonte(pezzi[i]);
    const righe = pezzi[i + 1].replace(/^\n/, "").split("\n").map((r) => r.replace(/[\u00a0\u202f]/g, " ").trim());
    const quando = leggiData(righe[0]);
    const resto = righe.slice(1);
    if (/^salute$/i.test(fonte)) {
      const lette = leggiMisure(quando ? resto : righe, quando?.data);
      misure.push(...lette.misure);
      incomplete.push(...lette.incomplete);
      continue;
    }
    const contenuto = resto.filter(Boolean).join(" · ");
    if (!contenuto) continue; // prova dell'automazione, senza una notifica
    const base = `${fonte}:${quando ? `${quando.data}T${quando.ora}` : righe[0]}|${contenuto}`;
    // due notifiche identiche sono due pagamenti: il numero le distingue
    const volta = (ripetute.get(base) || 0) + 1;
    ripetute.set(base, volta);
    const origine = volta > 1 ? `${base}|${volta}` : base;
    const importo = leggiImporto(contenuto);
    if (!quando || !importo || NON_SPESA.test(contenuto)) {
      fuori.push({ origine, testo: contenuto });
      continue;
    }
    const negozio = leggiNegozio(fonte, resto);
    const proposta = suggerisci(negozio);
    scadenze.push({
      origine,
      titolo: negozio || `Pagamento ${fonte}`,
      area: proposta?.area || "Personale",
      categoria: proposta?.categoria || "Altro",
      importo,
      data_scadenza: quando.data,
      data_pagamento: quando.data,
      stato: "Pagato",
      ricorrenza: "Una tantum",
      fornitore: negozio,
      note: `${fonte}: ${contenuto}`,
    });
  }
  return { scadenze, fuori, misure, incomplete };
}
