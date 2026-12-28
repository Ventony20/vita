import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { areaMeta, formatEuro } from "@/lib/vita";

export default function AreaDonut({ items = [] }) {
  const total = items.reduce((acc, item) => acc + item.totale, 0);

  return (
    <div className="card-surface flex h-full flex-col p-5">
      <div>
        <h2 className="font-display text-base font-bold tracking-tight">Per area</h2>
        <p className="text-xs text-muted-foreground">Ripartizione della spesa</p>
      </div>

      <div className="relative mt-1 h-[168px] w-full">
        {items.length > 0 ? (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={items}
                  dataKey="totale"
                  nameKey={(voce) => areaMeta(voce.area).label}
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                >
                  {items.map((entry) => (
                    <Cell key={entry.area} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid hsl(var(--border))",
                    background: "hsl(var(--popover))",
                    color: "hsl(var(--popover-foreground))",
                    fontSize: 12,
                  }}
                  formatter={(value) => formatEuro(value)}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="label-caps">Totale</span>
              <span className="tabular font-display text-lg font-bold tracking-tight">{formatEuro(total)}</span>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            Nessun dato ancora
          </div>
        )}
      </div>

      <ul className="mt-1 space-y-2">
        {items.map((entry) => (
          <li key={entry.area} className="flex items-center gap-2 text-xs">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="flex-1 text-muted-foreground">{areaMeta(entry.area).label}</span>
            <span className="tabular text-muted-foreground">
              {total > 0 ? `${Math.round((entry.totale / total) * 100)}%` : "0%"}
            </span>
            <span className="tabular w-16 text-right font-medium text-foreground">{formatEuro(entry.totale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}