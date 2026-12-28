/**
 * Propone area, categoria e ricorrenza dalle parole del titolo e del fornitore.
 * Prima lo faceva un'AI in rete; qui sono regole sul telefono, così il titolo non esce mai.
 */
const REGOLE = [
  // parole generiche e grandi catene, per i nomi che arrivano dalle notifiche di pagamento
  [/\b(eni|q8|esso|ip|autogrill carburanti|carburanti|easypark|parking)\b/, "Auto", "Trasporti", "Una tantum"],
  [/\b(universit[aà]|tasse universitarie|scuola)(?!\w)/, "Personale", "Istruzione", "Una tantum"],
  [/\bfarmacia\b/, "Salute", "Farmaco", "Una tantum"],
  [/\b(trenitalia|italo|trainline|flixbus|itabus|uber|taxi)\b/, "Personale", "Trasporti", "Una tantum"],
  [/\b(ryanair|easyjet|wizz|booking|hotel|hostel|airbnb)\b/, "Personale", "Viaggi", "Una tantum"],
  [/\b(aldi|despar|eurospar|lidl|coop|conad|carrefour|esselunga|pam|supermercat\w*|supermarket|minimarket|alimentari|panificio)\b/, "Personale", "Supermercato", "Una tantum"],
  [/\b(ticketmaster|teatro|cinema|festival|bowling|piscina)\b/, "Personale", "Svago", "Una tantum"],
  [/\b(zara|decathlon|ikea|amazon|vinted|temu|tabacch\w*)\b/, "Personale", "Acquisti", "Una tantum"],
  [/\b(bar|bistrot?|caff[eè]|cafe|pub|pizzeria|kebab|sushi|ristorante|restaurant|osteria|trattoria|rosticceria|gelateria|pasticceria|burger|mcdonald'?s|kfc|autogrill)(?!\w)/, "Personale", "Bar e ristoranti", "Una tantum"],
  [/\b(affitto|mutuo)\b/, "Casa", "Affitto/Mutuo", "Mensile"],
  [/\b(tagliando|gomme|pneumatici|meccanico|carrozz\w+)\b/, "Auto", "Manutenzione", "Una tantum"],
  [/\bbollo\b/, "Auto", "Bollo", "Annuale"],
  [/\brevisione\b/, "Auto", "Revisione", "Una tantum"],
  [/\b(rca|assicurazione (auto|moto|macchina))\b/, "Auto", "Assicurazione", "Annuale"],
  [/\b(benzina|gasolio|carburante|telepass|pedaggi\w*|parcheggio)\b/, "Auto", "Trasporti", "Una tantum"],
  [/\b(caldaia|idraulico|elettricista|condizionatore)\b/, "Casa", "Manutenzione", "Una tantum"],
  [/\b(luce|gas|acqua|internet|fibra|wifi|enel|a2a|hera|iren|tari|rifiuti|bolletta|condominio)\b/, "Casa", "Bolletta", "Una tantum"],
  [/\b(farmac\w+|medicin\w+)\b/, "Salute", "Farmaco", "Una tantum"],
  [/\b(esam[ei]|analisi|ecografia|radiografia|risonanza)\b/, "Salute", "Esame", "Una tantum"],
  [/\b(visita|dentista|dottor\w*|medico|oculista|fisioterap\w+|vaccin\w+)\b/, "Salute", "Visita", "Una tantum"],
  [/\b(passaporto|patente|carta d.?identit\w*|certificato)/, "Documenti", "Documento", "Una tantum"],
  [/\b(netflix|spotify|disney|amazon prime|prime video|dazn|sky|icloud|youtube|palestra|telefono|cellulare|iliad|vodafone|tim|windtre|abbonamento)\b/, "Abbonamenti", "Abbonamento", "Mensile"],
];

export function suggerisci(titolo, fornitore = "") {
  const testo = `${titolo} ${fornitore}`.toLowerCase();
  const trovata = REGOLE.find(([parole]) => parole.test(testo));
  return trovata ? { area: trovata[1], categoria: trovata[2], ricorrenza: trovata[3] } : null;
}
