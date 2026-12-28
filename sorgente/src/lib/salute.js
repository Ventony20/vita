/**
 * Le misure dell'app Salute che Vita conosce. Una riga al giorno, un campo per misura.
 * Le usano la lettura dell'archivio (esportazione.js), quella del testo di Comandi Rapidi (notifiche.js) e le pagine.
 *   tipo: "somma" se la giornata si somma (passi), "media" se si fa la media (battito), "ultimo" se vale l'ultima (peso)
 *   hk: nome nell'archivio di Salute · parole: come può chiamarsi nel testo · min e max: fuori di qui è un errore di lettura
 */
export const GRUPPI = ["Attività", "Sonno", "Cuore", "Corpo", "Altro"];

export const MISURE = [
  { campo: "passi", nome: "Passi", gruppo: "Attività", unita: "", decimali: 0, tipo: "somma", hk: "StepCount", min: 1, max: 200000, parole: ["passi", "steps", "step count"] },
  { campo: "distanza", nome: "A piedi e corsa", gruppo: "Attività", unita: "km", decimali: 2, tipo: "somma", hk: "DistanceWalkingRunning", min: 0.01, max: 300, parole: ["distanza", "distance", "walking + running distance", "walking and running distance"] },
  { campo: "piani", nome: "Piani saliti", gruppo: "Attività", unita: "", decimali: 0, tipo: "somma", hk: "FlightsClimbed", min: 1, max: 2000, parole: ["piani", "flights", "flights climbed"] },
  { campo: "energia", nome: "Calorie attive", gruppo: "Attività", unita: "kcal", decimali: 0, tipo: "somma", hk: "ActiveEnergyBurned", min: 1, max: 15000, parole: ["energia", "calorie attive", "active energy", "active calories"] },
  { campo: "esercizio", nome: "Esercizio", gruppo: "Attività", unita: "min", decimali: 0, tipo: "somma", hk: "AppleExerciseTime", min: 1, max: 1440, parole: ["esercizio", "exercise", "exercise minutes"] },
  { campo: "in_piedi", nome: "Ore in piedi", gruppo: "Attività", unita: "h", decimali: 0, tipo: "somma", min: 1, max: 24, parole: ["ore in piedi", "stand hours"] },
  { campo: "bici", nome: "Bici", gruppo: "Attività", unita: "km", decimali: 2, tipo: "somma", hk: "DistanceCycling", min: 0.01, max: 700, parole: ["bici", "cycling distance"] },
  { campo: "nuoto", nome: "Nuoto", gruppo: "Attività", unita: "km", decimali: 2, tipo: "somma", hk: "DistanceSwimming", min: 0.01, max: 100, parole: ["nuoto", "swimming distance"] },
  { campo: "basale", nome: "Calorie a riposo", gruppo: "Attività", unita: "kcal", decimali: 0, tipo: "somma", hk: "BasalEnergyBurned", min: 1, max: 8000, parole: ["calorie a riposo", "resting energy", "basal energy"] },

  { campo: "sonno", nome: "Sonno", gruppo: "Sonno", unita: "min", decimali: 0, tipo: "somma", durata: true, min: 10, max: 1440, parole: ["sonno", "sleep", "time asleep"] },
  { campo: "sonno_profondo", nome: "Profondo", gruppo: "Sonno", unita: "min", decimali: 0, tipo: "somma", durata: true, min: 1, max: 1440, parole: ["sonno profondo", "deep sleep"] },
  { campo: "sonno_rem", nome: "REM", gruppo: "Sonno", unita: "min", decimali: 0, tipo: "somma", durata: true, min: 1, max: 1440, parole: ["sonno rem", "rem sleep"] },
  { campo: "sonno_leggero", nome: "Leggero", gruppo: "Sonno", unita: "min", decimali: 0, tipo: "somma", durata: true, min: 1, max: 1440, parole: ["sonno leggero", "core sleep"] },
  { campo: "sveglio", nome: "Sveglio di notte", gruppo: "Sonno", unita: "min", decimali: 0, tipo: "somma", durata: true, min: 1, max: 1440, parole: ["sveglio", "awake"] },
  { campo: "a_letto", nome: "A letto", gruppo: "Sonno", unita: "min", decimali: 0, tipo: "somma", durata: true, min: 10, max: 1440, parole: ["a letto", "in bed"] },

  { campo: "battito", nome: "A riposo", esteso: "Battito a riposo", gruppo: "Cuore", unita: "bpm", decimali: 0, tipo: "media", hk: "RestingHeartRate", min: 20, max: 250, parole: ["battito", "battito a riposo", "heart rate", "resting heart rate"] },
  { campo: "battito_medio", nome: "Medio", esteso: "Battito medio", gruppo: "Cuore", unita: "bpm", decimali: 0, tipo: "media", hk: "HeartRate", min: 20, max: 250, parole: ["battito medio", "average heart rate"] },
  { campo: "battito_max", nome: "Massimo", esteso: "Battito massimo", gruppo: "Cuore", unita: "bpm", decimali: 0, tipo: "media", min: 20, max: 250, parole: ["battito massimo", "max heart rate"] },
  { campo: "battito_min", nome: "Minimo", esteso: "Battito minimo", gruppo: "Cuore", unita: "bpm", decimali: 0, tipo: "media", min: 20, max: 250, parole: ["battito minimo", "min heart rate"] },
  { campo: "battito_cammino", nome: "Camminando", esteso: "Battito camminando", gruppo: "Cuore", unita: "bpm", decimali: 0, tipo: "media", hk: "WalkingHeartRateAverage", min: 20, max: 250, parole: ["battito camminando", "walking heart rate"] },
  { campo: "hrv", nome: "Variabilità", esteso: "Variabilità del battito", gruppo: "Cuore", unita: "ms", decimali: 0, tipo: "media", hk: "HeartRateVariabilitySDNN", min: 1, max: 500, parole: ["variabilità", "hrv", "heart rate variability"] },
  { campo: "vo2", nome: "VO₂ max", gruppo: "Cuore", unita: "ml/kg/min", decimali: 1, tipo: "ultimo", hk: "VO2Max", min: 5, max: 100, parole: ["vo2", "vo2 max", "vo₂ max", "cardio fitness"] },
  { campo: "ossigeno", nome: "Ossigeno", esteso: "Ossigeno nel sangue", gruppo: "Cuore", unita: "%", decimali: 1, tipo: "media", hk: "OxygenSaturation", percento: true, min: 50, max: 100, parole: ["ossigeno", "blood oxygen", "oxygen saturation"] },
  { campo: "respiro", nome: "Respiro", esteso: "Respiri al minuto", gruppo: "Cuore", unita: "al min", decimali: 1, tipo: "media", hk: "RespiratoryRate", min: 3, max: 80, parole: ["respiro", "respiratory rate"] },
  { campo: "pressione_max", nome: "Pressione massima", gruppo: "Cuore", unita: "mmHg", decimali: 0, tipo: "media", hk: "BloodPressureSystolic", min: 50, max: 280, parole: ["pressione massima", "systolic"] },
  { campo: "pressione_min", nome: "Pressione minima", gruppo: "Cuore", unita: "mmHg", decimali: 0, tipo: "media", hk: "BloodPressureDiastolic", min: 20, max: 200, parole: ["pressione minima", "diastolic"] },

  { campo: "peso", nome: "Peso", gruppo: "Corpo", unita: "kg", decimali: 1, tipo: "ultimo", hk: "BodyMass", min: 20, max: 400, parole: ["peso", "weight", "body mass"] },
  { campo: "grasso", nome: "Massa grassa", gruppo: "Corpo", unita: "%", decimali: 1, tipo: "ultimo", hk: "BodyFatPercentage", percento: true, min: 2, max: 75, parole: ["massa grassa", "body fat", "body fat percentage"] },
  { campo: "magra", nome: "Massa magra", gruppo: "Corpo", unita: "kg", decimali: 1, tipo: "ultimo", hk: "LeanBodyMass", min: 10, max: 300, parole: ["massa magra", "lean body mass"] },
  { campo: "bmi", nome: "Indice di massa corporea", gruppo: "Corpo", unita: "", decimali: 1, tipo: "ultimo", hk: "BodyMassIndex", min: 8, max: 100, parole: ["bmi", "body mass index"] },
  { campo: "vita", nome: "Girovita", gruppo: "Corpo", unita: "cm", decimali: 1, tipo: "ultimo", hk: "WaistCircumference", min: 30, max: 300, parole: ["girovita", "waist circumference"] },
  { campo: "temperatura", nome: "Temperatura", gruppo: "Corpo", unita: "°C", decimali: 1, tipo: "media", hk: "BodyTemperature", min: 30, max: 45, parole: ["temperatura", "body temperature"] },
  { campo: "polso", nome: "Temperatura del polso", gruppo: "Corpo", unita: "°C", decimali: 1, tipo: "media", hk: "AppleSleepingWristTemperature", min: 25, max: 45, parole: ["temperatura del polso", "wrist temperature"] },
  { campo: "glicemia", nome: "Glicemia", gruppo: "Corpo", unita: "mg/dL", decimali: 0, tipo: "media", hk: "BloodGlucose", min: 20, max: 800, parole: ["glicemia", "blood glucose"] },

  { campo: "luce", nome: "Luce del giorno", gruppo: "Altro", unita: "min", decimali: 0, tipo: "somma", durata: true, hk: "TimeInDaylight", min: 1, max: 1440, parole: ["luce", "time in daylight"] },
  { campo: "mindfulness", nome: "Consapevolezza", gruppo: "Altro", unita: "min", decimali: 0, tipo: "somma", min: 1, max: 1440, parole: ["mindfulness", "mindful minutes"] },
  { campo: "acqua", nome: "Acqua", gruppo: "Altro", unita: "L", decimali: 2, tipo: "somma", hk: "DietaryWater", min: 0.01, max: 20, parole: ["acqua", "water"] },
  { campo: "calorie_mangiate", nome: "Calorie mangiate", gruppo: "Altro", unita: "kcal", decimali: 0, tipo: "somma", hk: "DietaryEnergyConsumed", min: 1, max: 20000, parole: ["calorie mangiate", "dietary energy"] },
  { campo: "proteine", nome: "Proteine", gruppo: "Altro", unita: "g", decimali: 0, tipo: "somma", hk: "DietaryProtein", min: 1, max: 1000, parole: ["proteine", "protein"] },
  { campo: "cuffie", nome: "Volume in cuffia", gruppo: "Altro", unita: "dB", decimali: 0, tipo: "media", hk: "HeadphoneAudioExposure", min: 10, max: 140, parole: ["volume in cuffia", "headphone audio levels"] },
];

export const nomeEsteso = (m) => m.esteso || m.nome;

/** Dall'unità scelta sull'iPhone a quella di Vita. */
const FATTORI = {
  km: { km: 1, mi: 1.609344, m: 0.001, yd: 0.0009144, ft: 0.0003048 },
  kg: { kg: 1, lb: 0.45359237, lbs: 0.45359237, g: 0.001, st: 6.35029318 },
  kcal: { kcal: 1, cal: 1, kj: 0.239006 },
  L: { l: 1, ml: 0.001, fl_oz_us: 0.0295735, "fl oz": 0.0295735 },
  cm: { cm: 1, m: 100, in: 2.54, ft: 30.48 },
  min: { min: 1, s: 1 / 60, sec: 1 / 60, hr: 60, h: 60 },
};

/** Il valore nell'unità di Vita, arrotondato; null se non è plausibile. */
export function convertiMisura(misura, valore, unita = "") {
  let v = Number(valore);
  const u = unita.toLowerCase();
  if (misura.unita === "°C") v = u.includes("f") ? ((v - 32) * 5) / 9 : v;
  else if (misura.campo === "glicemia") v = u.startsWith("mmol") ? v * 18.0156 : v;
  else if (misura.percento) v = v <= 1 ? v * 100 : v;
  else v *= FATTORI[misura.unita]?.[u] ?? 1;
  return valido(misura, v);
}

export function valido(misura, v) {
  const tondo = Number(v.toFixed(misura.decimali));
  return tondo >= misura.min && tondo <= misura.max ? tondo : null;
}

const cifre = (v, decimali) => v.toLocaleString("it-IT", { maximumFractionDigits: decimali });

export function durata(minuti) {
  const tondi = Math.round(minuti);
  const [ore, min] = [Math.floor(tondi / 60), tondi % 60];
  return ore ? `${ore} h${min ? ` ${min} min` : ""}` : `${min} min`;
}

export const testoMisura = (m, v) => (m.durata ? durata(v) : `${cifre(v, m.decimali)}${m.unita === "%" ? "%" : m.unita ? ` ${m.unita}` : ""}`);

/* --- calcoli per le pagine --- */

export const media = (numeri) => numeri.reduce((t, v) => t + v, 0) / numeri.length;

/** Le righe che hanno la misura. Oggi non è finito: nelle misure che si sommano abbasserebbe la media, quindi resta fuori. */
export function giorniDi(righe, misura, oggi) {
  const con = righe.filter((r) => typeof r[misura.campo] === "number");
  const finiti = misura.tipo === "somma" && misura.gruppo !== "Sonno" ? con.filter((r) => r.data < oggi) : con;
  return finiti.length ? finiti : con;
}

const lunedi = (iso) => {
  const d = new Date(`${iso}T00:00Z`);
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
};

/** Punti del grafico: un giorno, la media della settimana o quella del mese, secondo quanto è lungo il periodo. */
export function andamento(righe, campo) {
  if (!righe.length) return { passo: "giorno", punti: [] };
  const giorni = (Date.parse(righe.at(-1).data) - Date.parse(righe[0].data)) / 86400000 + 1;
  const passo = giorni <= 31 ? "giorno" : giorni <= 190 ? "settimana" : "mese";
  const chiave = { giorno: (d) => d, settimana: lunedi, mese: (d) => `${d.slice(0, 7)}-01` }[passo];
  const gruppi = new Map();
  righe.forEach((r) => {
    const k = chiave(r.data);
    if (!gruppi.has(k)) gruppi.set(k, []);
    gruppi.get(k).push(r[campo]);
  });
  return { passo, punti: [...gruppi].map(([data, valori]) => ({ data, valore: media(valori) })) };
}

/** Media per giorno della settimana, da lunedì a domenica; null dove non ci sono dati. */
export function settimanaTipo(righe, campo) {
  const giorni = Array.from({ length: 7 }, () => []);
  righe.forEach((r) => giorni[(new Date(`${r.data}T00:00Z`).getUTCDay() + 6) % 7].push(r[campo]));
  return giorni.map((valori) => (valori.length ? media(valori) : null));
}

/** Allenamenti riuniti per tipo, dal più frequente. */
export function perTipo(allenamenti) {
  const tipi = new Map();
  allenamenti.forEach((a) => {
    const t = tipi.get(a.tipo) || { tipo: a.tipo, volte: 0, minuti: 0, km: 0, kcal: 0 };
    t.volte += 1;
    t.minuti += a.durata || 0;
    t.km += a.distanza || 0;
    t.kcal += a.energia || 0;
    tipi.set(a.tipo, t);
  });
  return [...tipi.values()].sort((a, b) => b.volte - a.volte);
}
