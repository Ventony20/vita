/**
 * Propone area, categoria e ricorrenza dalle parole del titolo e del fornitore.
 * Prima lo faceva un'AI in rete; qui sono regole sul telefono, così il titolo non esce mai.
 */
const REGOLE = [
  [/\b(affitto|mutuo)\b/, "Casa", "Affitto/Mutuo", "Mensile"],
  [/\b(tagliando|gomme|pneumatici|meccanico|carrozz\w+)\b/, "Auto", "Manutenzione", "Una tantum"],
  [/\bbollo\b/, "Auto", "Bollo", "Annuale"],
  [/\brevisione\b/, "Auto", "Revisione", "Una tantum"],
  [/\b(rca|assicurazione (auto|moto|macchina))\b/, "Auto", "Assicurazione", "Annuale"],
  [/\b(benzina|gasolio|carburante|telepass|pedaggi\w*|parcheggio)\b/, "Auto", "Altro", "Una tantum"],
  [/\b(caldaia|idraulico|elettricista|condizionatore)\b/, "Casa", "Manutenzione", "Una tantum"],
  [/\b(luce|gas|acqua|internet|fibra|wifi|enel|a2a|hera|iren|tari|rifiuti|bolletta|condominio)\b/, "Casa", "Bolletta", "Una tantum"],
  [/\b(farmac\w+|medicin\w+)\b/, "Salute", "Farmaco", "Una tantum"],
  [/\b(esam[ei]|analisi|ecografia|radiografia|risonanza)\b/, "Salute", "Esame", "Una tantum"],
  [/\b(visita|dentista|dottor\w*|medico|oculista|fisioterap\w+|vaccin\w+)\b/, "Salute", "Visita", "Una tantum"],
  [/\b(passaporto|patente|carta d.?identit\w*|certificato)/, "Documenti", "Documento", "Una tantum"],
  [/\b(netflix|spotify|disney|prime|dazn|sky|icloud|youtube|palestra|telefono|cellulare|iliad|vodafone|tim|windtre|abbonamento)\b/, "Abbonamenti", "Abbonamento", "Mensile"],
];

export function suggerisci(titolo, fornitore = "") {
  const testo = `${titolo} ${fornitore}`.toLowerCase();
  const trovata = REGOLE.find(([parole]) => parole.test(testo));
  return trovata ? { area: trovata[1], categoria: trovata[2], ricorrenza: trovata[3] } : null;
}
