import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";
import { areaMeta, daysUntil, deadlineTone, dueLabel, formatDate, formatEuro } from "@/lib/vita";

const TONE_DOT = {
  late: "bg-destructive",
  soon: "bg-warn",
  ok: "bg-muted-foreground/40",
  paid: "bg-brand",
};

const TONE_TEXT = {
  late: "text-destructive",
  soon: "text-amber-400",
  ok: "text-muted-foreground",
  paid: "text-brand",
};

function linePath(values, width = 132, height = 34) {
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  return values
    .map((value, index) => {
      const x = index * step;
      const y = height - 4 - (value / max) * (height - 10);
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export default function DeadlineFeed({ items = [], weekly = [1, 2, 1, 3] }) {
  return (
    <div className="card-surface flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight">Prossime scadenze</h2>
          <p className="text-xs text-muted-foreground">Ordinate per urgenza · prossimi 60 giorni</p>
        </div>
        <div className="hidden sm:block">
          <svg viewBox="0 0 132 34" width="132" height="34" aria-hidden="true" className="overflow-visible">
            <path
              d={linePath(weekly)}
              pathLength="1"
              className="draw-line fill-none stroke-brand"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
          <CalendarClock className="h-6 w-6 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">Nessuna scadenza in vista</p>
          <p className="max-w-[240px] text-xs text-muted-foreground">
            Aggiungi la prima scadenza per iniziare a tenere tutto sotto controllo.
          </p>
        </div>
      ) : (
        <ul className="mt-3">
          {items.map((item) => {
            const days = daysUntil(item.data_scadenza);
            const tone = deadlineTone(days, item.stato === "Pagato");
            const area = areaMeta(item.area);
            return (
              <li
                key={item.id}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-t border-border py-3 first:border-t-0"
              >
                <span className={cn("h-2 w-2 shrink-0 rounded-full", TONE_DOT[tone])} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{item.titolo}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className={cn("font-medium", area.text)}>{area.label}</span>
                    <span className="mx-1">·</span>
                    {formatDate(item.data_scadenza)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular text-sm font-semibold text-foreground">
                    {item.importo ? formatEuro(item.importo) : "—"}
                  </p>
                  <p className={cn("text-[11px] font-medium", TONE_TEXT[tone])}>{dueLabel(days)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-auto pt-4">
        <Link
          to="/scadenze"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          Vedi tutte le scadenze
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}