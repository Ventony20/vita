import { cn } from "@/lib/utils";
import { formatEuro, formatLongDate, todayISO } from "@/lib/vita";
import { Receipt, Plus, FileUp } from "lucide-react";

export default function StatusHeader({ nome, pending, lateCount, soonCount, onSpesa, onScadenza, onDocumento }) {
  const hasIssues = lateCount > 0 || soonCount > 0;
  const statusText = !hasIssues
    ? "Tutto in ordine"
    : [lateCount > 0 ? `${lateCount} in ritardo` : null, soonCount > 0 ? `${soonCount} in arrivo` : null]
        .filter(Boolean)
        .join(" · ");

  const actions = [
    { label: "Registra spesa", icon: Receipt, onClick: onSpesa },
    { label: "Aggiungi scadenza", icon: Plus, onClick: onScadenza },
    { label: "Carica documento", icon: FileUp, onClick: onDocumento },
  ];

  return (
    <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <p className="label-caps">{formatLongDate(todayISO())}</p>
        <h1 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.05] tracking-tight">
          Buongiorno{nome ? `, ${nome.split(" ")[0]}` : ""}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                lateCount > 0 ? "bg-destructive" : hasIssues ? "bg-warn" : "bg-brand"
              )}
            />
            {statusText}
          </span>
          <p className="text-sm text-muted-foreground">
            <span className="tabular font-semibold text-foreground">{formatEuro(pending)}</span> da pagare questo mese
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 lg:shrink-0">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className="group flex flex-col items-start gap-2 rounded-2xl border border-border/80 bg-card px-3 py-3 text-left transition-colors hover:border-brand/40 sm:flex-row sm:items-center sm:px-4"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/12 text-brand">
              <action.icon className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="text-[11px] font-medium leading-tight text-foreground sm:text-sm">{action.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}