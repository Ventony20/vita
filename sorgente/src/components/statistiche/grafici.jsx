import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";
import { euro } from "@/components/statistiche/pezzi";

const ACCESO = "hsl(var(--brand))";
const SPENTO = "hsl(217 12% 50%)";
const TESTO = { fontSize: 11, fill: "hsl(var(--muted-foreground))" };
const breve = (v) => (v >= 1000 ? `${(v / 1000).toLocaleString("it-IT", { maximumFractionDigits: 1 })}k` : v);

function Nota({ active, payload, formato, titolo }) {
  const voci = (payload || []).filter((v) => v.value !== null && v.value !== undefined);
  if (!active || !voci.length) return null;
  return (
    <div className="glass-thick rounded-2xl px-3 py-2 text-xs">
      <p className="font-medium text-muted-foreground first-letter:uppercase">{titolo(voci[0].payload)}</p>
      {voci.map((v) => (
        <p key={v.dataKey} className="mt-0.5 flex items-baseline justify-between gap-3">
          <span className="text-muted-foreground">{voci.length > 1 ? v.name : null}</span>
          <span className="tabular text-sm font-semibold text-foreground">{formato(v.value)}</span>
        </p>
      ))}
    </div>
  );
}

function Legenda({ serie }) {
  if (serie.length < 2) return null;
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
      {serie.map((s) => (
        <li key={s.chiave} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.spenta ? SPENTO : ACCESO }} />
          {s.nome}
        </li>
      ))}
    </ul>
  );
}

const assi = (formatoAsse, dominio) => [
  <CartesianGrid key="g" vertical={false} stroke="hsl(var(--border))" />,
  <XAxis key="x" dataKey="label" axisLine={false} tickLine={false} tick={TESTO} dy={6} minTickGap={10} />,
  <YAxis key="y" axisLine={false} tickLine={false} width={44} tick={{ ...TESTO, fontSize: 10 }} tickFormatter={formatoAsse} domain={dominio} />,
];
const MARGINI = { top: 6, right: 6, left: -10, bottom: 0 };

/** Colonne: una serie, o due affiancate (la seconda in grigio). `scegli` riceve la riga toccata. */
export function Colonne({ dati, serie = [{ chiave: "valore", nome: "" }], formato = euro, titolo = (r) => r.label, altezza = 200, formatoAsse = breve, evidenzia, scegli }) {
  return (
    <>
      <Legenda serie={serie} />
      <div style={{ height: altezza }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dati} margin={MARGINI} barCategoryGap="22%" barGap={2} onClick={scegli ? (e) => e?.activePayload && scegli(e.activePayload[0].payload) : undefined}>
            {assi(formatoAsse, [0, "auto"])}
            <Tooltip content={<Nota formato={formato} titolo={titolo} />} cursor={{ fill: "hsl(var(--border) / 0.35)" }} />
            {serie.map((s) => (
              <Bar key={s.chiave} dataKey={s.chiave} name={s.nome} fill={s.spenta ? SPENTO : ACCESO} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
                {evidenzia ? dati.map((r, i) => <Cell key={i} fillOpacity={evidenzia(r) ? 1 : 0.45} />) : null}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}

export function Linee({ dati, serie = [{ chiave: "valore", nome: "" }], formato = euro, titolo = (r) => r.label, altezza = 200, dominio = [0, "auto"], formatoAsse = breve, punti = false }) {
  return (
    <>
      <Legenda serie={serie} />
      <div style={{ height: altezza }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={dati} margin={MARGINI}>
            {assi(formatoAsse, dominio)}
            <Tooltip content={<Nota formato={formato} titolo={titolo} />} cursor={{ stroke: "hsl(var(--muted-foreground))", strokeWidth: 1 }} />
            {[...serie].reverse().map((s) => (
              <Line
                key={s.chiave}
                dataKey={s.chiave}
                name={s.nome}
                type="linear"
                stroke={s.spenta ? SPENTO : ACCESO}
                strokeWidth={2}
                dot={punti ? { r: 3, fill: ACCESO, strokeWidth: 0 } : false}
                activeDot={{ r: 4, stroke: "hsl(var(--card))", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}

const TONI = ["bg-white/[0.06]", "bg-brand/25", "bg-brand/45", "bg-brand/65", "bg-brand/80", "bg-brand"];

/** Una casella per giorno, più accesa se si è speso di più. Si apre sulla settimana più recente. */
export function Calendario({ settimane, soglie, scelto, scegli }) {
  const tono = (g) => (g.totale ? 1 + soglie.filter((s) => g.totale > s).length : 0);
  const mese = (settimana, i) => {
    const primo = settimana.find((g) => g?.data.endsWith("-01")) || (i === 0 ? settimana.find(Boolean) : null);
    return primo ? new Date(`${primo.data}T12:00`).toLocaleDateString("it-IT", { month: "short" }).replace(".", "") : "";
  };
  return (
    <>
      <div className="flex gap-1.5">
        <div className="grid shrink-0 grid-rows-[14px_repeat(7,22px)] gap-[3px] text-[10px] leading-[22px] text-muted-foreground">
          <span />
          {["lun", "mar", "mer", "gio", "ven", "sab", "dom"].map((g) => <span key={g}>{g}</span>)}
        </div>
        <div className="scroll-x min-w-0 flex-1" ref={(el) => { if (el && !el.dataset.pronto) { el.scrollLeft = el.scrollWidth; el.dataset.pronto = "1"; } }}>
          <div className="flex w-max gap-[3px]">
            {settimane.map((settimana, i) => (
              <div key={i} className="grid w-[22px] shrink-0 grid-rows-[14px_repeat(7,22px)] gap-[3px]">
                <span className="overflow-visible whitespace-nowrap text-[10px] leading-[14px] text-muted-foreground">{mese(settimana, i)}</span>
                {settimana.map((g, j) =>
                  g ? (
                    <button
                      key={g.data}
                      type="button"
                      aria-label={`${g.data}: ${euro(g.totale)}`}
                      onClick={() => scegli(g)}
                      className={cn("rounded-[6px]", TONI[tono(g)], scelto === g.data && "ring-2 ring-foreground")}
                    />
                  ) : (
                    <span key={j} />
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1 text-[11px] text-muted-foreground">
        <span className="mr-1">Niente</span>
        {TONI.map((t) => <span key={t} className={cn("h-3 w-3 rounded-[4px]", t)} />)}
        <span className="ml-1">Tanto</span>
      </div>
    </>
  );
}
