import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { areaMeta, formatEuro } from "@/lib/vita";

function StackTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const voci = payload.filter((item) => Number(item.value) > 0);
  const total = voci.reduce((acc, item) => acc + Number(item.value), 0);

  return (
    <div className="glass-thick rounded-2xl px-3 py-2 text-xs">
      <p className="font-medium capitalize text-muted-foreground">{label}</p>
      <p className="tabular mt-0.5 text-sm font-semibold text-foreground">{formatEuro(total)}</p>
      <ul className="mt-1.5 space-y-1">
        {voci.map((item) => (
          <li key={item.dataKey} className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="flex-1 text-muted-foreground">{areaMeta(item.dataKey).label}</span>
            <span className="tabular text-foreground">{formatEuro(item.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MonthlyStackedChart({ data = [], legenda = [], title = "Confronto mese per mese", sub }) {
  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold tracking-tight">{title}</h2>
          <p className="text-xs text-muted-foreground">{sub || "Quanto pesa ogni area, mese per mese"}</p>
        </div>
      </div>

      {legenda.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-muted-foreground">
          Nessun dato ancora
        </div>
      ) : (
        <>
          <div className="mt-4 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 6, right: 6, left: -18, bottom: 0 }} barCategoryGap="24%">
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 6" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)}
                />
                <Tooltip content={<StackTooltip />} cursor={{ fill: "hsl(var(--border) / 0.35)" }} />
                {legenda.map((voce) => (
                  <Bar key={voce.area} dataKey={voce.area} stackId="spese" fill={voce.color} maxBarSize={40} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border/70 pt-3">
            {legenda.map((voce) => (
              <li key={voce.area} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: voce.color }} />
                {areaMeta(voce.area).label}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}