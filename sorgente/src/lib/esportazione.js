import { MISURE, convertiMisura, valido } from "./salute.js";

/**
 * Legge l'archivio che l'app Salute crea con "Export All Health Data" (uno zip con dentro export.xml).
 * Può pesare centinaia di MB: si scorre un pezzo alla volta e restano in memoria solo i totali per giorno.
 */
const QUANTITA = new Map(MISURE.filter((m) => m.hk).map((m) => [`HKQuantityTypeIdentifier${m.hk}`, m]));
const SONNO = "HKCategoryTypeIdentifierSleepAnalysis";
const MINDFUL = "HKCategoryTypeIdentifierMindfulSession";
const MISURA = Object.fromEntries(MISURE.map((m) => [m.campo, m]));

const ALLENAMENTI = {
  Walking: "Camminata", Running: "Corsa", Cycling: "Bici", Swimming: "Nuoto", Hiking: "Escursione", Yoga: "Yoga",
  TraditionalStrengthTraining: "Pesi", FunctionalStrengthTraining: "Forza funzionale", CoreTraining: "Addominali",
  HighIntensityIntervalTraining: "HIIT", Elliptical: "Ellittica", Rowing: "Canottaggio", StairClimbing: "Scale", Soccer: "Calcio",
  Tennis: "Tennis", Paddle: "Padel", Basketball: "Basket", Volleyball: "Pallavolo", Pilates: "Pilates", Boxing: "Boxe",
  DownhillSkiing: "Sci", Snowboarding: "Snowboard", MartialArts: "Arti marziali", Climbing: "Arrampicata", SocialDance: "Ballo",
  CardioDance: "Ballo", Cooldown: "Defaticamento", MixedCardio: "Cardio misto", Other: "Altro",
};

function attributo(tag, nome) {
  const inizio = tag.indexOf(` ${nome}="`);
  if (inizio < 0) return "";
  const da = inizio + nome.length + 3;
  return tag.slice(da, tag.indexOf('"', da));
}

/** "2026-05-01 09:14:23 +0200" → minuti: serve per le durate, che così reggono anche il cambio dell'ora. */
const minutiDi = (d) => Date.parse(`${d.slice(0, 10)}T${d.slice(11, 19)}${d.slice(20, 23)}:${d.slice(23, 25)}`) / 60000;
/** La notte appartiene al giorno in cui ci si sveglia: dalle 18 in poi conta il giorno dopo. */
function notteDi(fine) {
  const giorno = fine.slice(0, 10);
  if (Number(fine.slice(11, 13)) < 18) return giorno;
  return new Date(Date.parse(`${giorno}T00:00Z`) + 86400000).toISOString().slice(0, 10);
}

const presso = (mappa, chiave, crea) => {
  let v = mappa.get(chiave);
  if (v === undefined) mappa.set(chiave, (v = crea()));
  return v;
};

/** Minuti coperti da tratti che possono sovrapporsi. */
function unione(tratti) {
  let minuti = 0;
  let fine = -Infinity;
  [...tratti].sort((a, b) => a[0] - b[0]).forEach(([da, a]) => {
    if (a > fine) {
      minuti += a - Math.max(da, fine);
      fine = a;
    }
  });
  return minuti;
}

/** Riceve i tag uno alla volta e alla fine restituisce { misure, allenamenti } nel formato di Vita. */
export function lettoreSalute() {
  const somme = new Map(); // campo → giorno → fonte → 24 ore
  const letture = new Map(); // campo → giorno → { somma, volte, min, max, ultimo, quando }
  const notti = new Map(); // giorno → fonte → fase → tratti
  const anelli = new Map(); // giorno → campi ufficiali di Fitness
  const allenamenti = [];
  let correlazione = false;
  let allenamento = null;

  function somma(campo, inizio, fonte, valore) {
    const giorno = presso(presso(somme, campo, () => new Map()), inizio.slice(0, 10), () => new Map());
    presso(giorno, fonte, () => new Float64Array(24))[Number(inizio.slice(11, 13))] += valore;
  }

  function record(tag) {
    const tipo = attributo(tag, "type");
    const misura = QUANTITA.get(tipo);
    if (!misura && tipo !== SONNO && tipo !== MINDFUL) return;
    const inizio = attributo(tag, "startDate");
    const fine = attributo(tag, "endDate") || inizio;
    const fonte = attributo(tag, "sourceName");
    if (!/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d [+-]\d{4}$/.test(inizio)) return;
    if (tipo === SONNO) {
      const fase = attributo(tag, "value").replace("HKCategoryValueSleepAnalysis", "");
      const notte = presso(notti, notteDi(fine), () => new Map());
      const fasi = presso(notte, fonte, () => ({}));
      (fasi[fase] ??= []).push([minutiDi(inizio), minutiDi(fine)]);
      return;
    }
    if (tipo === MINDFUL) return somma("mindfulness", inizio, fonte, minutiDi(fine) - minutiDi(inizio));
    const grezzo = parseFloat(attributo(tag, "value"));
    if (!Number.isFinite(grezzo)) return;
    const unita = attributo(tag, "unit");
    if (misura.tipo === "somma") {
      // i pezzi sono piccoli: si converte senza arrotondare e si controlla solo il totale
      const v = convertiMisura({ ...misura, decimali: 9, min: 0, max: Infinity }, grezzo, unita);
      if (v) somma(misura.campo, inizio, fonte, v);
      return;
    }
    const v = convertiMisura({ ...misura, decimali: 4 }, grezzo, unita);
    if (v === null) return;
    const giorno = presso(presso(letture, misura.campo, () => new Map()), inizio.slice(0, 10), () => ({ somma: 0, volte: 0, min: v, max: v, ultimo: v, quando: "" }));
    giorno.somma += v;
    giorno.volte += 1;
    giorno.min = Math.min(giorno.min, v);
    giorno.max = Math.max(giorno.max, v);
    if (inizio >= giorno.quando) [giorno.ultimo, giorno.quando] = [v, inizio];
  }

  function anello(tag) {
    const giorno = attributo(tag, "dateComponents");
    if (!/^\d{4}-\d\d-\d\d$/.test(giorno)) return;
    const campi = {
      energia: convertiMisura(MISURA.energia, attributo(tag, "activeEnergyBurned"), attributo(tag, "activeEnergyBurnedUnit")),
      esercizio: convertiMisura(MISURA.esercizio, attributo(tag, "appleExerciseTime")),
      in_piedi: convertiMisura(MISURA.in_piedi, attributo(tag, "appleStandHours")),
    };
    anelli.set(giorno, Object.fromEntries(Object.entries(campi).filter(([, v]) => v !== null)));
  }

  function apriAllenamento(tag) {
    const inizio = attributo(tag, "startDate");
    const tipo = attributo(tag, "workoutActivityType").replace("HKWorkoutActivityType", "");
    const minuti = convertiMisura({ unita: "min", decimali: 0, min: 1, max: 2880 }, attributo(tag, "duration"), attributo(tag, "durationUnit") || "min");
    allenamento = null;
    if (!inizio || !minuti) return;
    allenamento = {
      origine: `salute:${inizio.slice(0, 16)}|${tipo}`,
      tipo: ALLENAMENTI[tipo] || tipo.replace(/([a-z])([A-Z])/g, "$1 $2") || "Altro",
      data: inizio.slice(0, 10),
      ora: inizio.slice(11, 16),
      durata: minuti,
    };
    // fino a iOS 15 distanza e calorie erano scritte qui
    dettaglio("distanza", attributo(tag, "totalDistance"), attributo(tag, "totalDistanceUnit"));
    dettaglio("energia", attributo(tag, "totalEnergyBurned"), attributo(tag, "totalEnergyBurnedUnit"));
    allenamenti.push(allenamento);
  }

  function dettaglio(campo, valore, unita) {
    const limiti = campo === "distanza" ? { unita: "km", decimali: 2, min: 0.01, max: 1000 } : campo === "energia" ? MISURA.energia : MISURA.battito;
    const v = valore && convertiMisura(limiti, valore, unita);
    if (v) allenamento[campo] = v;
  }

  function statistica(tag) {
    if (!allenamento) return;
    const tipo = attributo(tag, "type").replace("HKQuantityTypeIdentifier", "");
    if (tipo.startsWith("Distance")) dettaglio("distanza", attributo(tag, "sum"), attributo(tag, "unit"));
    else if (tipo === "ActiveEnergyBurned") dettaglio("energia", attributo(tag, "sum"), attributo(tag, "unit"));
    else if (tipo === "HeartRate") dettaglio("battito", attributo(tag, "average"), attributo(tag, "unit"));
  }

  return {
    tag(nome, tag) {
      // dentro una Correlation ci sono copie di dati già scritti fuori
      if (nome === "Correlation") correlazione = !tag.endsWith("/>");
      else if (nome === "/Correlation") correlazione = false;
      else if (nome === "Record") correlazione || record(tag);
      else if (nome === "ActivitySummary") anello(tag);
      else if (nome === "Workout") apriAllenamento(tag);
      else if (nome === "WorkoutStatistics") statistica(tag);
    },
    fine() {
      const giorni = new Map();
      const metti = (data, campo, v) => {
        const buono = valido(MISURA[campo], v);
        if (buono !== null) presso(giorni, data, () => ({ data }))[campo] = buono;
      };
      // iPhone e Apple Watch contano gli stessi passi: ora per ora vale la fonte che ne ha di più
      somme.forEach((perGiorno, campo) =>
        perGiorno.forEach((fonti, data) => {
          let totale = 0;
          for (let ora = 0; ora < 24; ora += 1) totale += Math.max(...[...fonti.values()].map((ore) => ore[ora]));
          metti(data, campo, totale);
        }));
      letture.forEach((perGiorno, campo) =>
        perGiorno.forEach((g, data) => {
          metti(data, campo, MISURA[campo].tipo === "ultimo" ? g.ultimo : g.somma / g.volte);
          if (campo !== "battito_medio") return;
          metti(data, "battito_min", g.min);
          metti(data, "battito_max", g.max);
        }));
      notti.forEach((fonti, data) => {
        const viste = [...fonti.values()].map((f) => {
          const [profondo, rem, leggero] = [f.AsleepDeep, f.AsleepREM, f.AsleepCore].map((t) => t || []);
          const sonno = unione([...profondo, ...rem, ...leggero, ...(f.AsleepUnspecified || []), ...(f.Asleep || [])]);
          return {
            sonno,
            sonno_profondo: unione(profondo),
            sonno_rem: unione(rem),
            sonno_leggero: unione(leggero),
            sveglio: unione(f.Awake || []),
            a_letto: unione(f.InBed || []),
          };
        });
        // più app possono raccontare la stessa notte: vale quella con le fasi, poi quella che ha visto più sonno
        const migliore = viste.sort((a, b) => !!b.sonno_rem - !!a.sonno_rem || b.sonno - a.sonno)[0];
        const letto = Math.max(...viste.map((v) => v.a_letto));
        Object.entries({ ...migliore, a_letto: letto }).forEach(([campo, v]) => metti(data, campo, v));
      });
      anelli.forEach((campi, data) => Object.entries(campi).forEach(([campo, v]) => metti(data, campo, v)));
      const misure = [...giorni.values()].sort((a, b) => a.data.localeCompare(b.data));
      return { misure, allenamenti };
    },
  };
}

/** Trova export.xml dentro lo zip leggendo solo l'indice in fondo al file. */
async function apriZip(file) {
  const vista = async (da, a) => new DataView(await file.slice(da, a).arrayBuffer());
  const codaDa = Math.max(0, file.size - 65557);
  const coda = await vista(codaDa, file.size);
  let p = coda.byteLength - 22;
  while (p >= 0 && coda.getUint32(p, true) !== 0x06054b50) p -= 1;
  if (p < 0) return null;
  const indiceDa = coda.getUint32(p + 16, true);
  const indice = await vista(indiceDa, indiceDa + coda.getUint32(p + 12, true));
  const nomi = new TextDecoder();
  let scelto = null;
  for (let i = 0; i + 46 <= indice.byteLength && indice.getUint32(i, true) === 0x02014b50; ) {
    const lungo = indice.getUint16(i + 28, true);
    const nome = nomi.decode(new Uint8Array(indice.buffer, i + 46, lungo));
    const voce = { metodo: indice.getUint16(i + 10, true), chiuso: indice.getUint32(i + 20, true), aperto: indice.getUint32(i + 24, true), da: indice.getUint32(i + 42, true) };
    // il nome cambia con la lingua del telefono: è l'xml più grande che non sia quello clinico
    if (/\.xml$/i.test(nome) && !/cda/i.test(nome) && voce.aperto > (scelto?.aperto ?? -1)) scelto = voce;
    i += 46 + lungo + indice.getUint16(i + 30, true) + indice.getUint16(i + 32, true);
  }
  if (!scelto || scelto.chiuso === 0xffffffff) return null;
  const testa = await vista(scelto.da, scelto.da + 30);
  const inizio = scelto.da + 30 + testa.getUint16(26, true) + testa.getUint16(28, true);
  const dati = file.slice(inizio, inizio + scelto.chiuso);
  if (scelto.metodo === 0) return { flusso: dati.stream(), peso: scelto.aperto };
  if (scelto.metodo !== 8) return null;
  return { flusso: dati.stream().pipeThrough(new DecompressionStream("deflate-raw")), peso: scelto.aperto };
}

const TAG = /<(Record|Workout|WorkoutStatistics|ActivitySummary|\/?Correlation)\b(?:"[^"]*"|[^">])*>/g;

/** Restituisce { misure, allenamenti }, o null se non è un archivio di Salute. `avanza` riceve da 0 a 1. */
export async function leggiEsportazione(file, avanza = () => {}) {
  const firma = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  const origine = firma[0] === 0x50 && firma[1] === 0x4b ? await apriZip(file) : { flusso: file.stream(), peso: file.size };
  if (!origine) return null;
  const lettore = lettoreSalute();
  const testo = new TextDecoder();
  const pezzi = origine.flusso.getReader();
  let resto = "";
  let letti = 0;
  let salute = false;
  let pausa = performance.now();
  const scorri = (parte) => {
    for (const m of parte.matchAll(TAG)) lettore.tag(m[1], m[0]);
  };
  for (;;) {
    const { done, value } = await pezzi.read();
    if (done) break;
    letti += value.length;
    resto += testo.decode(value, { stream: true });
    // un tag sta sempre su una riga: si leggono solo quelle finite
    const fine = resto.lastIndexOf("\n") + 1;
    if (!salute && resto.includes("<HealthData")) salute = true;
    if (!salute && letti > 1_000_000) return null;
    if (!fine) continue;
    scorri(resto.slice(0, fine));
    resto = resto.slice(fine);
    if (performance.now() - pausa > 100) {
      avanza(Math.min(letti / origine.peso, 1));
      await new Promise((ok) => setTimeout(ok)); // lascia ridisegnare lo schermo
      pausa = performance.now();
    }
  }
  scorri(resto + testo.decode());
  if (!salute) return null;
  return lettore.fine();
}
