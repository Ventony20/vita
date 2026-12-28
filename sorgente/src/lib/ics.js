import { consegnaFile } from "@/lib/telefono";

function pad(value) {
  return String(value).padStart(2, "0");
}

function stamp(date = new Date()) {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(
    date.getUTCHours()
  )}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function escapeText(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Costruisce un file iCalendar con una scadenza per evento.
 * Su iPhone l'apertura del file propone "Aggiungi al Calendario".
 */
export function deadlinesToICS(items = []) {
  const now = stamp();
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Vita//Scadenze//IT", "CALSCALE:GREGORIAN"];

  items.forEach((item) => {
    if (!item.data_scadenza) return;
    const day = item.data_scadenza.slice(0, 10).replace(/-/g, "");
    const summary = `${item.titolo}${Number(item.importo) > 0 ? ` · ${Number(item.importo).toFixed(0)} €` : ""}`;
    const description = [item.area, item.categoria, item.fornitore].filter(Boolean).join(" · ");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${item.id || `${day}-${summary.length}`}@vita`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${day}`,
      `SUMMARY:${escapeText(summary)}`,
      description ? `DESCRIPTION:${escapeText(description)}` : "",
      "BEGIN:VALARM",
      "TRIGGER:-P2D",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(`${item.appuntamento ? "Tra 2 giorni" : "Scade tra 2 giorni"}: ${item.titolo}`)}`,
      "END:VALARM",
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return lines.filter(Boolean).join("\r\n");
}

export function downloadDeadlinesICS(items, filename = "vita-scadenze.ics") {
  return consegnaFile(deadlinesToICS(items), filename, "text/calendar");
}
