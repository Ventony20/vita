import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatEuro } from "@/lib/vita";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs shadow-xl">
      <p className="font-medium capitalize text-muted-foreground">{label}</p>
      <p className="tabular mt-0.5 text-sm font-semibold text-foreground">{formatEuro(payload[0].value)}</p>
    </div>
  );
}

export default function TrendAreaChart({ data = [], title = "Andamento spese", sub = "Ultimi 6 mesi", ogni = "al mese" }) {
  const total = data.reduce((acc, item) => acc + item.totale, 0);
  const average = data.length ? total / data.length : 0;

  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold tracking-tight">{title}</h2>
          <p className="text-xs text-muted-foreground">{sub}</p>
        </div>
        <div className="text-right">
          <p className="tabular font-display text-lg font-bold leading-none tracking-tight">{formatEuro(total)}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">media {formatEuro(average)} {ogni}</p>
        </div>
      </div>

      <div className="mt-4 h-[228px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="vitaTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--brand))" stopOpacity={0.42} />
                <stop offset="100%" stopColor="hsl(var(--brand))" stopOpacity={0} />
              </linearGradient>
            </defs>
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
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "hsl(var(--border))", strokeWidth: 1 }} />
            <ReferenceLine y={average} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 5" strokeOpacity={0.5} />
            <Area
              type="monotone"
              dataKey="totale"
              stroke="hsl(var(--brand))"
              strokeWidth={2.4}
              fill="url(#vitaTrendFill)"
              activeDot={{ r: 4, fill: "hsl(var(--brand))", stroke: "hsl(var(--card))", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}