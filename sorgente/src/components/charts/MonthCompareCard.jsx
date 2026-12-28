import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { areaMeta, formatEuro } from "@/lib/vita";

function Delta({ value }) {
  if (value === null) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
        <Minus className="h-3 w-3" /> primo mese
      </span>
    );
  }
  const up = value > 0;
  const flat = Math.abs(value) < 1;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[11px] font-semibold",
        flat ? "text-muted-foreground" : up ? "text-destructive" : "text-brand"
      )}
    >
      {flat ? <Minus className="h-3 w-3" /> : up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {flat ? "stabile" : `${Math.abs(Math.round(value))}%`}
    </span>
  );
}

export default function MonthCompareCard({ mese, precedente, totale, precedenteTotale, righe = [] }) {
  const delta = precedenteTotale > 0 ? ((totale - precedenteTotale) / precedenteTotale) * 100 : null;
  const maxTotale = Math.max(totale, precedenteTotale, 1);
  const maxRiga = Math.max(...righe.map((riga) => Math.max(riga.attuale, riga.precedente)), 1);

  return (
    <div className="card-surface flex h-full flex-col p-5">
      <div>
        <h2 className="font-display text-base font-bold tracking-tight">Mese dopo mese</h2>
        <p className="text-xs capitalize text-muted-foreground">
          {precedente} → {mese}
        </p>
      </div>

      <div className="mt-4 space-y-2.5">
        <div>
          <div className="flex items-baseline justify-between text-xs">
            <span className="capitalize text-muted-foreground">{mese}</span>
            <span className="tabular font-semibold text-foreground">{formatEuro(totale)}</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max((totale / maxTotale) * 100, 3)}%`,
                background: "linear-gradient(90deg, hsl(var(--brand)), hsl(var(--chart-2)))",
              }}
            />
          </div>
        </div>
        <div>
          <div className="flex items-baseline justify-between text-xs">
            <span className="capitalize text-muted-foreground">{precedente}</span>
            <span className="tabular font-medium text-muted-foreground">{formatEuro(precedenteTotale)}</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-muted-foreground/40"
              style={{ width: `${Math.max((precedenteTotale / maxTotale) * 100, 3)}%` }}
            />
          </div>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          Variazione totale <Delta value={delta} />
        </p>
      </div>

      <div className="mt-4 flex-1 border-t border-border/70 pt-3">
        {righe.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nessuna spesa nei due mesi.</p>
        ) : (
          <ul className="space-y-2.5">
            {righe.map((riga) => {
              const variazione = riga.precedente > 0 ? ((riga.attuale - riga.precedente) / riga.precedente) * 100 : null;
              return (
                <li key={riga.area}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">{areaMeta(riga.area).label}</span>
                    <span className="flex items-center gap-2">
                      <span className="tabular text-muted-foreground">{formatEuro(riga.attuale)}</span>
                      <Delta value={variazione} />
                    </span>
                  </div>
                  <div className="mt-1 flex flex-col gap-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${(riga.attuale / maxRiga) * 100}%`, backgroundColor: riga.color }}
                      />
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-muted-foreground/35"
                        style={{ width: `${(riga.precedente / maxRiga) * 100}%` }}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="mt-3 text-[10px] text-muted-foreground">Barra colorata = {mese} · barra grigia = {precedente}</p>
    </div>
  );
}