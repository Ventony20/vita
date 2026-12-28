import { formatEuro } from "@/lib/vita";

const MONTHS = ["lug", "ago", "set", "ott", "nov", "dic"];

export default function SpendBarsCard({ values = [], labels = MONTHS, title = "Spese casa", sub = "Ultimi 6 mesi" }) {
  const max = Math.max(...values, 1);
  const total = values.reduce((sum, value) => sum + value, 0);
  const average = values.length ? total / values.length : 0;

  return (
    <div className="card-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{sub}</p>
        </div>
        <p className="tabular text-sm font-semibold text-foreground">{formatEuro(total)}</p>
      </div>

      <div className="mt-4 flex h-[72px] items-end gap-1.5">
        {values.map((value, index) => {
          const height = Math.max((value / max) * 100, 6);
          const isLast = index === values.length - 1;
          return (
            <div key={index} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex h-[56px] w-full items-end">
                <div
                  className={`w-full rounded-t-[4px] ${isLast ? "bg-brand" : "bg-secondary"}`}
                  style={{ height: `${height}%` }}
                  title={formatEuro(value)}
                />
              </div>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{labels[index]}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs">
        <span className="text-muted-foreground">Media mensile</span>
        <span className="tabular font-medium text-foreground">{formatEuro(average)}</span>
      </div>
    </div>
  );
}