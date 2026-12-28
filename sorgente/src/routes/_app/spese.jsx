import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useCollection } from "@/hooks/use-collection";
import { formatEuro, sum, todayISO } from "@/lib/vita";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import TrendAreaChart from "@/components/charts/TrendAreaChart";
import AreaDonut from "@/components/charts/AreaDonut";
import CategoryRanking from "@/components/charts/CategoryRanking";
import MonthlyStackedChart from "@/components/charts/MonthlyStackedChart";
import MonthCompareCard from "@/components/charts/MonthCompareCard";
import SpendBarsCard from "@/components/dashboard/SpendBarsCard";

export const Route = createFileRoute("/_app/spese")({
  component: SpesePage,
});

const AREA_COLORS = {
  Casa: "#34D399",
  Auto: "#38BDF8",
  Salute: "#FB7185",
  Documenti: "#A78BFA",
  Abbonamenti: "#FBBF24",
  Personale: "#94A3B8",
};

const RANGES = [6, 12, 24];

function monthSeries(count) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleDateString("it-IT", { month: "short" }).replace(".", ""),
    };
  });
}

function shiftMonth(key, delta) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function nomeMese(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("it-IT", { month: "long" });
}

function SpesePage() {
  const { items, loading } = useCollection("Scadenza", {}, { sort: "data_scadenza" });
  const [range, setRange] = useState(6);

  const oggi = todayISO();
  const anno = oggi.slice(0, 4);
  const meseCorrente = oggi.slice(0, 7);
  const conImporto = items.filter((item) => Number(item.importo) > 0);

  const mesi = monthSeries(range);
  const serie = mesi.map((mese) => ({
    label: mese.label,
    totale: sum(conImporto.filter((item) => item.data_scadenza?.startsWith(mese.key))),
  }));

  const nelPeriodo = conImporto.filter((item) => item.data_scadenza >= mesi[0].key && item.data_scadenza.slice(0, 7) <= meseCorrente);

  const casaItems = conImporto.filter((item) => item.area === "Casa");
  const serieCasa = mesi.map((mese) =>
    sum(casaItems.filter((item) => item.data_scadenza?.startsWith(mese.key)))
  );

  const perArea = Object.entries(
    nelPeriodo.reduce((acc, item) => {
      const area = item.area || "Personale";
      acc[area] = (acc[area] || 0) + Number(item.importo || 0);
      return acc;
    }, {})
  )
    .map(([area, totale]) => ({ area, totale, color: AREA_COLORS[area] || "#94A3B8" }))
    .sort((a, b) => b.totale - a.totale);

  const perCategoria = Object.entries(
    nelPeriodo.reduce((acc, item) => {
      const categoria = item.categoria || "Altro";
      acc[categoria] = (acc[categoria] || 0) + Number(item.importo || 0);
      return acc;
    }, {})
  )
    .map(([categoria, totale]) => ({ categoria, totale }))
    .sort((a, b) => b.totale - a.totale)
    .slice(0, 6);

  const totaleAnno = sum(conImporto.filter((item) => item.data_scadenza?.startsWith(anno)));
  const totaleMese = sum(conImporto.filter((item) => item.data_scadenza?.startsWith(meseCorrente)));
  const meseScorso = shiftMonth(meseCorrente, -1);
  const totaleMeseScorso = sum(conImporto.filter((item) => item.data_scadenza?.startsWith(meseScorso)));
  const delta = totaleMeseScorso > 0 ? ((totaleMese - totaleMeseScorso) / totaleMeseScorso) * 100 : null;

  const media = serie.reduce((total, mese) => total + mese.totale, 0) / (serie.length || 1);
  const daPagare = sum(items.filter((item) => item.stato !== "Pagato"));

  const areeConDati = perArea.map((entry) => entry.area);
  const legenda = perArea.map((entry) => ({ area: entry.area, color: entry.color }));

  const stacked = mesi.map((mese) => {
    const riga = { label: mese.label };
    areeConDati.forEach((area) => {
      riga[area] = sum(
        conImporto.filter((item) => item.area === area && item.data_scadenza?.startsWith(mese.key))
      );
    });
    return riga;
  });

  const confronto = areeConDati
    .map((area) => ({
      area,
      color: AREA_COLORS[area] || "#94A3B8",
      attuale: sum(conImporto.filter((item) => item.area === area && item.data_scadenza?.startsWith(meseCorrente))),
      precedente: sum(conImporto.filter((item) => item.area === area && item.data_scadenza?.startsWith(meseScorso))),
    }))
    .filter((riga) => riga.attuale > 0 || riga.precedente > 0)
    .sort((a, b) => b.attuale - a.attuale);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Statistiche" title="Spese" description="Dove vanno i tuoi soldi, mese per mese.">
        <div className="inline-flex rounded-full border border-border/80 bg-secondary/60 p-1 text-xs font-medium">
          {RANGES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRange(value)}
              className={cn(
                "rounded-full px-3 py-1.5 transition-colors",
                range === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              {value} mesi
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Questo mese" value={formatEuro(totaleMese)} hint="spese previste" delta={delta} />
        <StatTile label={`Media ${range} mesi`} value={formatEuro(media)} hint="al mese" />
        <StatTile label="Totale anno" value={formatEuro(totaleAnno)} hint={anno} />
        <StatTile label="Ancora da pagare" value={formatEuro(daPagare)} tone="warn" hint="voci aperte" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TrendAreaChart data={serie} sub={`Ultimi ${range} mesi`} />
        </div>
        <AreaDonut items={perArea} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MonthlyStackedChart
            data={stacked}
            legenda={legenda}
            sub={`Ultimi ${range} mesi · altezza = spesa del mese, colori = aree`}
          />
        </div>
        <MonthCompareCard
          mese={nomeMese(meseCorrente)}
          precedente={nomeMese(meseScorso)}
          totale={totaleMese}
          precedenteTotale={totaleMeseScorso}
          righe={confronto}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CategoryRanking items={perCategoria} />
        <SpendBarsCard
          values={serieCasa}
          labels={serie.map((mese) => mese.label)}
          title="Spese casa"
          sub={`Ultimi ${range} mesi · solo area Casa`}
        />
      </div>

      {loading ? <p className="text-center text-xs text-muted-foreground">Caricamento…</p> : null}
    </div>
  );
}