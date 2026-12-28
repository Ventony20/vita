/**
 * I calcoli della pagina Statistiche. Nessuna grafica e nessun accesso all'archivio:
 * si passa l'elenco delle voci e si ottengono numeri.
 * Le voci contano nel giorno di data_scadenza, come nella pagina Spese. A differenza di quella,
 * qui entra solo il pagato: le voci in attesa e le cauzioni si contano a parte (fuoriDalConto).
 */
const GIORNO = 86400000;

export const numeroGiorno = (iso) => Date.parse(`${iso}T00:00Z`) / GIORNO;
export const isoDa = (numero) => new Date(numero * GIORNO).toISOString().slice(0, 10);
const ultimoDelMese = (anno, mese) => new Date(Date.UTC(anno, mese, 0)).getUTCDate();

/** Sposta una data di n mesi; il 31 diventa l'ultimo giorno del mese di arrivo. */
export function spostaMesi(iso, n) {
  const [a, m, g] = iso.split("-").map(Number);
  const inizio = new Date(Date.UTC(a, m - 1 + n, 1));
  const [anno, mese] = [inizio.getUTCFullYear(), inizio.getUTCMonth() + 1];
  return `${anno}-${String(mese).padStart(2, "0")}-${String(Math.min(g, ultimoDelMese(anno, mese))).padStart(2, "0")}`;
}

export const totale = (righe) => Math.round(righe.reduce((t, r) => t + r.importo * 100, 0)) / 100;

export function mediana(numeri) {
  return quantile(numeri, 0.5);
}

export function quantile(numeri, q) {
  if (!numeri.length) return 0;
  const ordinati = [...numeri].sort((a, b) => a - b);
  const posto = (ordinati.length - 1) * q;
  const sotto = Math.floor(posto);
  const sopra = Math.ceil(posto);
  return ordinati[sotto] + (ordinati[sopra] - ordinati[sotto]) * (posto - sotto);
}

/** Lo stesso negozio scritto in modi diversi: contano solo le parole, senza "S.p.A." o "S.r.l." in fondo. */
const chiaveNegozio = (nome) =>
  nome.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/ (s ?p ?a?|s ?r ?l ?s?)$/, "");

const CAUZIONE = "Cauzione";
const avvenute = (voci, oggi) =>
  voci.filter((v) => Number(v.importo) > 0 && /^\d{4}-\d\d-\d\d/.test(v.data_scadenza || "") && v.data_scadenza.slice(0, 10) <= oggi);

/** Le spese vere, pagate fino a oggi, in ordine di data. */
export function preparaSpese(voci, oggi) {
  return ordinaVoci(avvenute(voci, oggi).filter((v) => v.stato === "Pagato" && v.categoria !== CAUZIONE));
}

/** Soldi che non sono spesa corrente: cauzioni versate, che possono tornare, e voci scadute ancora da pagare. */
export function fuoriDalConto(voci, oggi) {
  const passate = avvenute(voci, oggi);
  return {
    cauzioni: ordinaVoci(passate.filter((v) => v.stato === "Pagato" && v.categoria === CAUZIONE)),
    attesa: ordinaVoci(passate.filter((v) => v.stato !== "Pagato")),
  };
}

function ordinaVoci(voci) {
  return voci
    .map((v) => {
      const negozio = (v.fornitore || v.titolo || "Senza nome").trim();
      return {
        id: v.id,
        titolo: v.titolo || negozio,
        data: v.data_scadenza.slice(0, 10),
        importo: Number(v.importo),
        categoria: v.categoria || "Altro",
        area: v.area || "Personale",
        ricorrenza: v.ricorrenza,
        negozio,
        chiave: chiaveNegozio(negozio) || negozio,
      };
    })
    .sort((a, b) => a.data.localeCompare(b.data));
}

/** I periodi che si possono scegliere: quelli mobili e un pulsante per ogni anno con spese. */
export function elencoPeriodi(spese, oggi) {
  const anni = [...new Set(spese.map((s) => s.data.slice(0, 4)))].reverse();
  return [
    { id: "1", nome: "Mese" },
    { id: "3", nome: "3 mesi" },
    { id: "6", nome: "6 mesi" },
    { id: "12", nome: "12 mesi" },
    ...anni.map((anno) => ({ id: `anno-${anno}`, nome: anno })),
    { id: "tutto", nome: "Tutto" },
  ].map((p) => ({ ...p, ...estremi(p.id, spese, oggi) }));
}

/** Inizio, fine e lo stesso tratto di tempo precedente, tagliato allo stesso giorno per un confronto alla pari. */
function estremi(id, spese, oggi) {
  const prima = spese[0]?.data || oggi;
  if (id === "tutto") return { da: prima, a: oggi, confronto: null };
  let da;
  let a = oggi;
  let mesi;
  if (id.startsWith("anno-")) {
    const anno = id.slice(5);
    da = `${anno}-01-01`;
    if (`${anno}-12-31` < oggi) a = `${anno}-12-31`;
    mesi = 12;
  } else {
    mesi = Number(id);
    da = spostaMesi(`${oggi.slice(0, 7)}-01`, 1 - mesi);
  }
  const confronto = { da: spostaMesi(da, -mesi), a: spostaMesi(a, -mesi) };
  // l'ultimo giorno del mese si confronta con l'ultimo giorno, anche se il mese prima è più lungo
  if (spostaMesi(`${a.slice(0, 7)}-31`, 0) === a) confronto.a = spostaMesi(`${confronto.a.slice(0, 7)}-31`, 0);
  // senza dati per tutto il tratto precedente il confronto direbbe il falso
  return { da: da < prima ? prima : da, a, confronto: confronto.da >= prima ? confronto : null };
}

export const nelTratto = (spese, tratto) => (tratto ? spese.filter((s) => s.data >= tratto.da && s.data <= tratto.a) : []);

export const variazione = (ora, prima) => (prima > 0 ? ((ora - prima) / prima) * 100 : null);

function perChiave(righe, campo) {
  const gruppi = new Map();
  righe.forEach((r) => gruppi.set(r[campo], [...(gruppi.get(r[campo]) || []), r]));
  return gruppi;
}

/** Numeri principali di un tratto di tempo. */
export function riassunto(righe, tratto) {
  const giorni = numeroGiorno(tratto.a) - numeroGiorno(tratto.da) + 1;
  const perGiorno = [...perChiave(righe, "data")].map(([data, r]) => ({ data, totale: totale(r), quante: r.length }));
  const speso = totale(righe);
  const importi = righe.map((r) => r.importo);

  let serie = { giorni: 0 };
  let ultimo = numeroGiorno(tratto.da) - 1;
  [...perGiorno.map((g) => numeroGiorno(g.data)), numeroGiorno(tratto.a) + 1].forEach((n) => {
    if (n - ultimo - 1 > serie.giorni) serie = { giorni: n - ultimo - 1, da: isoDa(ultimo + 1), a: isoDa(n - 1) };
    ultimo = n;
  });

  return {
    speso,
    quante: righe.length,
    giorni,
    alGiorno: speso / giorni,
    alMese: (speso / giorni) * 30.44,
    medio: righe.length ? speso / righe.length : 0,
    mediano: mediana(importi),
    giorniSenza: giorni - perGiorno.length,
    serieSenza: serie,
    giornoTop: perGiorno.reduce((m, g) => (g.totale > (m?.totale || 0) ? g : m), null),
    negozi: new Set(righe.map((r) => r.chiave)).size,
  };
}

/** Classifica per categoria, area o negozio, con il confronto sul tratto precedente. */
export function classifica(righe, prima, campo) {
  const vecchie = perChiave(prima, campo);
  const speso = totale(righe);
  return [...perChiave(righe, campo)]
    .map(([chiave, r]) => {
      const t = totale(r);
      return {
        chiave,
        nome: campo === "chiave" ? r[r.length - 1].negozio : chiave,
        totale: t,
        quante: r.length,
        medio: t / r.length,
        quota: speso ? (t / speso) * 100 : 0,
        prima: totale(vecchie.get(chiave) || []),
        ultima: r[r.length - 1].data,
      };
    })
    .sort((a, b) => b.totale - a.totale);
}

export function mesiTra(da, a) {
  const mesi = [];
  for (let m = `${da.slice(0, 7)}-01`; m <= a; m = spostaMesi(m, 1)) mesi.push(m.slice(0, 7));
  return mesi;
}

export function perMese(righe, tratto) {
  const gruppi = new Map();
  righe.forEach((r) => gruppi.set(r.data.slice(0, 7), [...(gruppi.get(r.data.slice(0, 7)) || []), r]));
  return mesiTra(tratto.da, tratto.a).map((mese) => {
    const r = gruppi.get(mese) || [];
    const t = totale(r);
    return { mese, totale: t, quante: r.length, medio: r.length ? t / r.length : 0 };
  });
}

/** Lunedì = 0. La media divide per quante volte quel giorno è capitato, anche senza spese. */
export function perGiornoSettimana(righe, tratto) {
  const giorni = Array.from({ length: 7 }, () => ({ totale: 0, quante: 0, volte: 0 }));
  const indice = (n) => (((n + 3) % 7) + 7) % 7; // il giorno 0 era un giovedì
  for (let n = numeroGiorno(tratto.da); n <= numeroGiorno(tratto.a); n += 1) giorni[indice(n)].volte += 1;
  righe.forEach((r) => {
    const g = giorni[indice(numeroGiorno(r.data))];
    g.totale += r.importo;
    g.quante += 1;
  });
  return giorni.map((g) => ({ ...g, media: g.volte ? g.totale / g.volte : 0 }));
}

const PARTI = [[1, 7], [8, 14], [15, 21], [22, 31]];

/** In che parte del mese si spende: media al giorno, perché l'ultima parte è più lunga. */
export function perParteDelMese(righe, tratto) {
  const parti = PARTI.map(([da, a]) => ({ da, a, totale: 0, quante: 0, volte: 0 }));
  const indice = (iso) => Math.min(3, Math.floor((Number(iso.slice(8)) - 1) / 7));
  for (let n = numeroGiorno(tratto.da); n <= numeroGiorno(tratto.a); n += 1) parti[indice(isoDa(n))].volte += 1;
  righe.forEach((r) => {
    const p = parti[indice(r.data)];
    p.totale += r.importo;
    p.quante += 1;
  });
  return parti.map((p) => ({ ...p, media: p.volte ? p.totale / p.volte : 0 }));
}

const FASCE = [
  [0, 5, "Fino a 5 €"],
  [5, 10, "5 – 10 €"],
  [10, 20, "10 – 20 €"],
  [20, 50, "20 – 50 €"],
  [50, 100, "50 – 100 €"],
  [100, Infinity, "Oltre 100 €"],
];

/** Quanti pagamenti piccoli e quanti grandi. Il limite alto è compreso. */
export function perFascia(righe) {
  const speso = totale(righe);
  return FASCE.map(([da, a, nome]) => {
    const r = righe.filter((x) => x.importo > da && x.importo <= a);
    const t = totale(r);
    return { nome, totale: t, quante: r.length, quota: speso ? (t / speso) * 100 : 0 };
  });
}

/** Una casella per giorno, a settimane intere che iniziano di lunedì. */
export function calendario(righe, tratto) {
  const gruppi = perChiave(righe, "data");
  const da = numeroGiorno(tratto.da);
  const a = numeroGiorno(tratto.a);
  const lunedi = da - ((da + 3) % 7);
  const settimane = [];
  for (let s = lunedi; s <= a; s += 7) {
    settimane.push(
      Array.from({ length: 7 }, (_, i) => {
        const n = s + i;
        if (n < da || n > a) return null;
        const r = gruppi.get(isoDa(n)) || [];
        return { data: isoDa(n), totale: totale(r), quante: r.length };
      })
    );
  }
  // soglie sui giorni con spese: un solo giorno enorme non spegne tutti gli altri
  const attivi = [...gruppi.values()].map(totale);
  return { settimane, soglie: [0.25, 0.5, 0.75, 0.93].map((q) => quantile(attivi, q)) };
}

/** Le spese degli stessi mesi in due anni di seguito. */
export function annoSuAnno(spese, oggi) {
  const anno = Number(oggi.slice(0, 4));
  const gruppi = new Map();
  spese.forEach((s) => gruppi.set(s.data.slice(0, 7), (gruppi.get(s.data.slice(0, 7)) || 0) + s.importo));
  const mesi = Array.from({ length: 12 }, (_, i) => {
    const m = String(i + 1).padStart(2, "0");
    return { mese: `${anno}-${m}`, ora: gruppi.get(`${anno}-${m}`) || 0, prima: gruppi.get(`${anno - 1}-${m}`) || 0 };
  });
  const finoA = { da: `${anno - 1}-01-01`, a: spostaMesi(oggi, -12) };
  return {
    anno,
    mesi,
    ora: totale(spese.filter((s) => s.data >= `${anno}-01-01`)),
    prima: totale(nelTratto(spese, finoA)),
    completo: (spese[0]?.data || oggi) <= finoA.da,
  };
}

/** I mesi finiti prima di quello in corso, al massimo n, interi e con dati. */
function mesiFiniti(spese, oggi, n) {
  const inizio = `${oggi.slice(0, 7)}-01`;
  const prima = spese[0]?.data || oggi;
  return Array.from({ length: n }, (_, i) => spostaMesi(inizio, i - n))
    .filter((m) => m >= prima)
    .map((m) => m.slice(0, 7));
}

/** Come sta andando il mese rispetto a un mese tipico, e dove potrebbe finire. */
export function ritmoDelMese(spese, oggi) {
  const mese = oggi.slice(0, 7);
  const giorno = Number(oggi.slice(8));
  const [a, m] = mese.split("-").map(Number);
  const giorni = ultimoDelMese(a, m);
  const cumulata = (key) => {
    const somme = Array(32).fill(0);
    spese.filter((s) => s.data.startsWith(key)).forEach((s) => (somme[Number(s.data.slice(8))] += s.importo));
    for (let i = 1; i < 32; i += 1) somme[i] += somme[i - 1];
    return somme;
  };
  const ora = cumulata(mese);
  const passati = mesiFiniti(spese, oggi, 6).map(cumulata);
  const serie = Array.from({ length: giorni }, (_, i) => ({
    giorno: i + 1,
    ora: i + 1 <= giorno ? ora[i + 1] : null,
    tipico: passati.length ? mediana(passati.map((p) => p[i + 1])) : null,
  }));
  const speso = ora[giorno];
  const resto = passati.map((p) => p[31] - p[giorno]);
  return {
    serie,
    speso,
    giorno,
    giorni,
    mesi: passati.length,
    tipicoOggi: passati.length ? mediana(passati.map((p) => p[giorno])) : null,
    // con meno di tre mesi alle spalle una previsione sarebbe inventata
    previsione:
      passati.length >= 3
        ? { centro: speso + mediana(resto), da: speso + quantile(resto, 0.25), a: speso + quantile(resto, 0.75) }
        : null,
  };
}

/** Media e spesa tipica sugli ultimi mesi interi, per stimare i prossimi dodici. */
export function proiezioneAnnua(spese, oggi) {
  const finiti = mesiFiniti(spese, oggi, 6);
  if (finiti.length < 3) return null;
  const totali = finiti.map((m) => totale(spese.filter((s) => s.data.startsWith(m))));
  const media = totali.reduce((t, v) => t + v, 0) / totali.length;
  return { mesi: finiti.length, media, tipico: mediana(totali), anno: media * 12 };
}

const RITMI = [
  { nome: "ogni mese", da: 26, a: 35, volte: 12 },
  { nome: "ogni 2 mesi", da: 55, a: 67, volte: 6 },
  { nome: "ogni 3 mesi", da: 84, a: 98, volte: 4 },
  { nome: "ogni 6 mesi", da: 175, a: 190, volte: 2 },
  { nome: "ogni anno", da: 355, a: 375, volte: 1 },
];

function ritmoDi(righe, oggi) {
  if (righe.length < 3) return null;
  const date = righe.map((r) => numeroGiorno(r.data));
  const salti = date.slice(1).map((d, i) => d - date[i]);
  const ritmo = RITMI.find((r) => mediana(salti) >= r.da && mediana(salti) <= r.a);
  if (!ritmo) return null;
  const regolari = salti.filter((s) => s >= ritmo.da - 3 && s <= ritmo.a + 3).length;
  const importo = mediana(righe.map((r) => r.importo));
  const simili = righe.filter((r) => Math.abs(r.importo - importo) <= importo * 0.35).length;
  if (regolari / salti.length < 0.7 || simili / righe.length < 0.7) return null;
  // se l'ultimo atteso è saltato da un pezzo, non è più attivo
  if (numeroGiorno(oggi) - date[date.length - 1] > ritmo.a * 1.4) return null;
  const ultimi = righe.slice(-3);
  const tipico = totale(ultimi) / ultimi.length;
  return {
    nome: righe[righe.length - 1].negozio,
    chiave: righe[0].chiave,
    ritmo: ritmo.nome,
    quante: righe.length,
    importo: tipico,
    anno: tipico * ritmo.volte,
    ultima: righe[righe.length - 1].data,
    prossima: isoDa(date[date.length - 1] + Math.round(mediana(salti))),
    ids: righe.map((r) => r.id),
  };
}

/** Pagamenti che tornano a intervalli regolari e con importi simili, trovati da soli. */
export function ricorrenti(spese, oggi) {
  const trovati = [];
  for (const righe of perChiave(spese, "chiave").values()) {
    const intero = ritmoDi(righe, oggi);
    if (intero) {
      trovati.push(intero);
      continue;
    }
    // lo stesso negozio può avere un addebito fisso in mezzo ad altri acquisti
    for (const uguali of perChiave(righe, "importo").values()) {
      const uno = ritmoDi(uguali, oggi);
      if (uno) trovati.push(uno);
    }
  }
  return trovati.sort((a, b) => b.anno - a.anno);
}

/** Quello che è già segnato da pagare da domani in poi. */
export function impegni(voci, oggi) {
  return voci
    .filter((v) => v.stato !== "Pagato" && Number(v.importo) > 0 && v.data_scadenza > oggi)
    .sort((a, b) => a.data_scadenza.localeCompare(b.data_scadenza));
}

/** Negozi visti per la prima volta nel periodo. */
export function negoziNuovi(spese, righe, da) {
  const vecchi = new Set(spese.filter((s) => s.data < da).map((s) => s.chiave));
  return classifica(righe.filter((r) => !vecchi.has(r.chiave)), [], "chiave");
}

/** Negozi dove si torna quasi sempre: presenti in almeno due terzi degli ultimi sei mesi interi. */
export function abituali(spese, oggi) {
  const finiti = mesiFiniti(spese, oggi, 6);
  if (finiti.length < 3) return [];
  const righe = spese.filter((s) => finiti.includes(s.data.slice(0, 7)));
  return classifica(righe, [], "chiave")
    .map((n) => ({ ...n, mesi: new Set(righe.filter((r) => r.chiave === n.chiave).map((r) => r.data.slice(0, 7))).size }))
    .filter((n) => n.mesi >= (finiti.length * 2) / 3)
    .map((n) => ({ ...n, alMese: n.totale / finiti.length, su: finiti.length }));
}

const GRUPPI = {
  Necessarie: [
    "Affitto/Mutuo", "Bolletta", "Bollo", "Assicurazione", "Revisione", "Manutenzione", "Visita",
    "Esame", "Farmaco", "Documento", "Supermercato", "Trasporti", "Istruzione",
  ],
  "Per piacere": ["Bar e ristoranti", "Viaggi", "Svago", "Acquisti", "Abbonamento"],
  Persone: ["Persone"],
};
const gruppoDi = (categoria) => Object.keys(GRUPPI).find((g) => GRUPPI[g].includes(categoria)) || "Da classificare";

/** Le categorie riunite per tipo di spesa. */
export function perGruppo(righe, prima) {
  const con = (elenco) => elenco.map((r) => ({ ...r, gruppo: gruppoDi(r.categoria) }));
  return classifica(con(righe), con(prima), "gruppo");
}
