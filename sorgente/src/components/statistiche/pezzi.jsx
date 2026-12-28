import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatEuro } from "@/lib/vita";
import { Button } from "@/components/ui/button";

/** Sotto i 100 € i centesimi contano, sopra sono rumore. */
export const euro = (valore) => formatEuro(valore, Math.abs(valore) < 100 && !Number.isInteger(valore) ? 2 : 0);
export const numero = (valore, decimali = 0) => valore.toLocaleString("it-IT", { maximumFractionDigits: decimali });
export const quante = (n, uno, tanti) => `${numero(n)} ${n === 1 ? uno : tanti}`;
export const dataPiena = (iso) => formatDate(iso, { year: "numeric" });

export function nomeMese(key, opzioni = { month: "long", year: "numeric" }) {
  const [anno, mese] = key.split("-").map(Number);
  return new Date(anno, mese - 1, 1).toLocaleDateString("it-IT", opzioni);
}

/** "+12%": rosso se si spende di più, verde se di meno, come nel resto dell'app. */
export function Variazione({ valore, className }) {
  if (valore === null || valore === undefined) return null;
  const tondo = Math.round(valore);
  return (
    <span className={cn("tabular whitespace-nowrap font-semibold", tondo > 0 ? "text-destructive" : tondo < 0 ? "text-brand" : "text-muted-foreground", className)}>
      {tondo > 0 ? "+" : tondo < 0 ? "−" : ""}
      {numero(Math.abs(tondo))}%
    </span>
  );
}

export function Scheda({ titolo, sotto, destra, children, className }) {
  return (
    <section className={cn("card-surface p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold tracking-tight">{titolo}</h2>
          {sotto ? <p className="mt-0.5 text-xs text-muted-foreground">{sotto}</p> : null}
        </div>
        {destra}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Vuoto({ children }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

/** Riga di scelte che scorre di lato. */
export function Scelte({ opzioni, valore, onChange, etichetta, className }) {
  return (
    <div role="group" aria-label={etichetta} className={cn("scroll-x flex w-fit max-w-full rounded-full glass-fill p-1 text-[13px] font-medium", className)}>
      {opzioni.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={valore === o.id}
          onClick={() => onChange(o.id)}
          className={cn("press shrink-0 whitespace-nowrap rounded-full px-3.5 py-2", valore === o.id ? "glass-lens text-foreground" : "text-muted-foreground")}
        >
          {o.nome}
        </button>
      ))}
    </div>
  );
}

/** Una voce con la sua barra. Con onClick si apre il dettaglio. */
export function RigaBarra({ nome, valore, sotto, quota, variazione, onClick, accesa }) {
  const Riga = onClick ? "button" : "div";
  return (
    <Riga {...(onClick ? { type: "button", onClick } : {})} className={cn("block w-full text-left", onClick && "press")}>
      <span className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="min-w-0 truncate font-medium text-foreground">{nome}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="tabular font-semibold text-foreground">{valore}</span>
          {onClick ? <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" /> : null}
        </span>
      </span>
      <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <span className={cn("block h-full rounded-full", accesa === false ? "bg-brand/50" : "bg-brand")} style={{ width: `${quota > 0 ? Math.max(quota, 1.5) : 0}%` }} />
      </span>
      {sotto || variazione !== undefined ? (
        <span className="mt-1 flex justify-between gap-3 text-[11px] text-muted-foreground">
          <span className="min-w-0 truncate">{sotto}</span>
          <Variazione valore={variazione} />
        </span>
      ) : null}
    </Riga>
  );
}

/** Mostra le prime righe e un pulsante per le altre. */
export function Elenco({ righe, primi = 8, passo = 20, children }) {
  const [quanti, setQuanti] = useState(primi);
  return (
    <>
      <div className="space-y-4">{righe.slice(0, quanti).map(children)}</div>
      {righe.length > quanti ? (
        <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => setQuanti(quanti + passo)}>
          Mostra altre ({righe.length - quanti})
        </Button>
      ) : null}
    </>
  );
}

/** Coppie nome e valore, una per riga. */
export function Dati({ righe }) {
  return (
    <dl className="divide-y divide-border">
      {righe.filter(Boolean).map(({ nome, valore, sotto, onClick }) => {
        const Riga = onClick ? "button" : "div";
        return (
          <Riga key={nome} {...(onClick ? { type: "button", onClick } : {})} className={cn("flex w-full items-center justify-between gap-4 py-2.5 text-left first:pt-0 last:pb-0", onClick && "press")}>
            <dt className="min-w-0 text-[13px] text-muted-foreground">
              {nome}
              {sotto ? <span className="block text-[11px]">{sotto}</span> : null}
            </dt>
            <dd className="tabular flex shrink-0 items-center gap-1.5 text-right text-sm font-semibold text-foreground">
              {valore}
              {onClick ? <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" /> : null}
            </dd>
          </Riga>
        );
      })}
    </dl>
  );
}
