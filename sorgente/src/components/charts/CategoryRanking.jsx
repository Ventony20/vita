import { formatEuro } from "@/lib/vita";

export default function CategoryRanking({ items = [], title = "Categorie principali", sub = "Dove spendi di più" }) {
  const max = Math.max(...items.map((item) => item.totale), 1);

  return (
    <div className="card-surface flex h-full flex-col p-5">
      <div>
        <h2 className="font-display text-base font-bold tracking-tight">{title}</h2>
        <p className="text-xs text-muted-foreground">{sub}</p>
      </div>

      {items.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">Ancora nessuna spesa registrata.</p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {items.map((item, index) => (
            <li key={item.categoria}>
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="flex items-center gap-2 font-medium text-foreground">
                  <span className="tabular w-4 text-[10px] text-muted-foreground">{index + 1}</span>
                  {item.categoria}
                </span>
                <span className="tabular text-muted-foreground">{formatEuro(item.totale)}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max((item.totale / max) * 100, 4)}%`,
                    background:
                      index === 0
                        ? "linear-gradient(90deg, hsl(var(--brand)), hsl(var(--chart-2)))"
                        : "hsl(var(--brand) / 0.55)",
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}