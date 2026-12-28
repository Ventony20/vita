import { AREE, CATEGORIE, RICORRENZE } from "./vita.js";

// Il formato "Vita-arrivi": lo controllano l'app quando riceve e lo strumento che spedisce.
const CAMPI_SCADENZA = {
  titolo: "string", area: "string", categoria: "string", importo: "number", data_scadenza: "string", stato: "string",
  data_pagamento: "string", ricorrenza: "string", fornitore: "string", note: "string",
};
const TIPI_VISITA = ["Visita", "Esame", "Vaccino", "Terapia", "Altro"];
const CAMPI_VISITA = ["origine", "tipo", "titolo", "medico", "struttura", "data", "prossima_data", "esito", "note"];
const DATA = /^\d{4}-\d\d-\d\d$/;

const importo = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;
const soloCampi = (v, campi) => Object.keys(v).every((k) => campi.includes(k));
const saldoValido = (v) =>
  v && v.origine && DATA.test(v.data) && importo(v.investimenti) && importo(v.liquidita) && soloCampi(v, ["origine", "data", "investimenti", "liquidita"]);
const titoloValido = (v) =>
  v && v.origine && typeof v.nome === "string" && v.nome && (v.valore === undefined || importo(v.valore)) && soloCampi(v, ["origine", "nome", "valore"]);

const CAMPI_CORREZIONE = ["origine", "titolo", "fornitore", "area", "categoria"];
const correzioneValida = (v) =>
  v && CAMPI_CORREZIONE.every((k) => typeof v[k] === "string" && v[k]) && soloCampi(v, CAMPI_CORREZIONE) &&
  AREE.includes(v.area) && CATEGORIE.includes(v.categoria);

/** Restituisce { scadenze, visite, saldi, titoli, correzioni } di un file "Vita-arrivi", o null se anche una sola voce non è valida. */
export function leggiArrivi(testo) {
  let file;
  try {
    file = JSON.parse(testo);
  } catch {
    return null;
  }
  if (file?.app !== "Vita-arrivi" || !Array.isArray(file.scadenze)) return null;
  const visite = file.visite ?? [];
  const { saldi = [], titoli = [], correzioni = [] } = file;
  if (![visite, saldi, titoli, correzioni].every(Array.isArray)) return null;
  if (!saldi.every(saldoValido) || !titoli.every(titoloValido) || !correzioni.every(correzioneValida)) return null;
  const valide = file.scadenze.every(
    (v) =>
      v && typeof v.origine === "string" && v.origine && v.titolo && DATA.test(v.data_scadenza) &&
      (!v.data_pagamento || DATA.test(v.data_pagamento)) &&
      ["Da pagare", "Pagato"].includes(v.stato) && AREE.includes(v.area) && CATEGORIE.includes(v.categoria) &&
      (v.ricorrenza === undefined || RICORRENZE.includes(v.ricorrenza)) &&
      Object.entries(v).every(([k, x]) => k === "origine" || (typeof x === CAMPI_SCADENZA[k] && !Number.isNaN(x)))
  );
  const visiteValide = visite.every(
    (v) =>
      v && v.origine && v.titolo && TIPI_VISITA.includes(v.tipo) && DATA.test(v.data) &&
      (!v.prossima_data || DATA.test(v.prossima_data)) &&
      Object.entries(v).every(([k, x]) => CAMPI_VISITA.includes(k) && typeof x === "string")
  );
  return valide && visiteValide ? { scadenze: file.scadenze, visite, saldi, titoli, correzioni, esatto: file.esatto === true } : null;
}
