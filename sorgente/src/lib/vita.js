export const AREE = ["Casa", "Auto", "Salute", "Documenti", "Abbonamenti", "Personale"];

export const AREA_META = {
  Casa: { label: "Casa", dot: "bg-brand", soft: "bg-brand/12", text: "text-brand" },
  Auto: { label: "Auto", dot: "bg-sky-400", soft: "bg-sky-500/12", text: "text-sky-400" },
  Salute: { label: "Salute", dot: "bg-rose-400", soft: "bg-rose-500/12", text: "text-rose-400" },
  Documenti: { label: "Documenti", dot: "bg-violet-400", soft: "bg-violet-500/12", text: "text-violet-400" },
  // il nome salvato nei dati resta "Abbonamenti": cambia solo quello mostrato
  Abbonamenti: { label: "Subscriptions", dot: "bg-warn", soft: "bg-warn/12", text: "text-amber-400" },
  Personale: { label: "Personale", dot: "bg-slate-400", soft: "bg-slate-500/12", text: "text-slate-300" },
};

export const CATEGORIE = [
  "Affitto/Mutuo",
  "Bolletta",
  "Bollo",
  "Assicurazione",
  "Revisione",
  "Manutenzione",
  "Visita",
  "Esame",
  "Farmaco",
  "Abbonamento",
  "Documento",
  "Supermercato",
  "Bar e ristoranti",
  "Trasporti",
  "Viaggi",
  "Svago",
  "Acquisti",
  "Persone",
  "Istruzione",
  "Cauzione",
  "Altro",
];

export const RICORRENZE = [
  "Una tantum",
  "Mensile",
  "Bimestrale",
  "Trimestrale",
  "Semestrale",
  "Annuale",
];

export function areaMeta(area) {
  return AREA_META[area] || AREA_META.Personale;
}

export function parseDate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function todayISO() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function daysUntil(value) {
  const target = parseDate(value);
  if (!target) return null;
  const today = parseDate(todayISO());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function formatEuro(value, decimals = 0) {
  const n = Number(value) || 0;
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function formatDate(value, options = {}) {
  const date = parseDate(value);
  if (!date) return "—";
  return date.toLocaleDateString("it-IT", { day: "numeric", month: "short", ...options });
}

export function formatLongDate(value) {
  const date = parseDate(value);
  if (!date) return "—";
  const text = date.toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function dueLabel(days) {
  if (days === null) return "";
  if (days < -1) return `${Math.abs(days)} giorni fa`;
  if (days === -1) return "ieri";
  if (days === 0) return "oggi";
  if (days === 1) return "domani";
  return `tra ${days} giorni`;
}

export function deadlineTone(days, paid) {
  if (paid) return "paid";
  if (days === null) return "ok";
  if (days < 0) return "late";
  if (days <= 7) return "soon";
  return "ok";
}

export function monthLabel(value = todayISO()) {
  const date = parseDate(value) || new Date();
  return date.toLocaleDateString("it-IT", { month: "long" });
}

export function sum(list, key = "importo") {
  return list.reduce((total, item) => total + (Number(item[key]) || 0), 0);
}