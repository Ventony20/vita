import { useRef, useState } from "react";
import { ChartColumn, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Link, createFileRoute } from "@tanstack/react-router";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { formatEuro, sum, todayISO } from "@/lib/vita";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import RecordCard from "@/components/common/RecordCard";
import DaPagare from "@/components/scadenze/DaPagare";
import ScadenzaRow from "@/components/scadenze/ScadenzaRow";
import ScadenzaDialog from "@/components/scadenze/ScadenzaDialog";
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

const RANGES = [1, 6, 12, 24];
// le spese di un mese si mostrano a pezzi
const PAGINA = 30;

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

function giorniDelMese(key) {
  const [year, month] = key.split("-").map(Number);
  return Array.from({ length: new Date(year, month, 0).getDate() }, (_, index) => ({
    key: `${key}-${String(index + 1).padStart(2, "0")}`,
    label: String(index + 1),
  }));
}

function SpesePage() {
  const { items, loading, reload } = useCollection("Scadenza", {}, { sort: "data_scadenza" });
  const [range, setRange] = useState(6);
  const [meseScelto, setMeseScelto] = useState(todayISO().slice(0, 7));
  const [quante, setQuante] = useState(PAGINA);
  const [dialog, setDialog] = useState({ open: false, initial: null });
  const grafico = useRef(null);

  const oggi = todayISO();
  const anno = oggi.slice(0, 4);
  const meseCorrente = oggi.slice(0, 7);
  const conImporto = items.filter((item) => Number(item.importo) > 0);

  const unMese = range === 1;
  const mese = unMese ? meseScelto : meseCorrente;
  const primoMese = conImporto[0]?.data_scadenza.slice(0, 7) || meseCorrente;

  const mesi = monthSeries(unMese ? 6 : range);
  // con un mese solo il grafico va giorno per giorno
  const serie = (unMese ? giorniDelMese(mese) : mesi).map((mese) => ({
    label: mese.label,
    totale: sum(conImporto.filter((item) => item.data_scadenza?.startsWith(mese.key))),
  }));

  const nelPeriodo = conImporto.filter((item) => {
    const suo = item.data_scadenza.slice(0, 7);
    return suo >= (unMese ? mese : mesi[0].key) && suo <= mese;
  });
  const delMese = unMese ? [...nelPeriodo].reverse() : [];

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
  const totaleDi = (key) => sum(conImporto.filter((item) => item.data_scadenza?.startsWith(key)));
  const totaleMese = totaleDi(meseCorrente);
  const totaleMeseScorso = totaleDi(shiftMonth(meseCorrente, -1));
  const mesePrima = shiftMonth(mese, -1);
  const delta = totaleMeseScorso > 0 ? ((totaleMese - totaleMeseScorso) / totaleMeseScorso) * 100 : null;

  const media = mesi.reduce((total, { key }) => total + totaleDi(key), 0) / mesi.length;
  const periodo = unMese ? `${nomeMese(mese)} ${mese.slice(0, 4)}` : `Ultimi ${range} mesi`;

  function scegliPeriodo(mesiScelti, key = meseCorrente) {
    setRange(mesiScelti);
    setMeseScelto(key);
    setQuante(PAGINA);
  }

  /** Dai riquadri: cambia periodo e porta al grafico. */
  function apri(mesiScelti) {
    scegliPeriodo(mesiScelti);
    requestAnimationFrame(() => grafico.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function toggle(item) {
    const paid = item.stato === "Pagato";
    await dati.Scadenza.update(item.id, { stato: paid ? "Da pagare" : "Pagato", data_pagamento: paid ? "" : oggi });
    await reload();
  }

  async function remove(item) {
    await dati.Scadenza.delete(item.id);
    toast.success("Spesa eliminata");
    await reload();
  }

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

  const confronto = Object.keys(AREA_COLORS)
    .map((area) => ({
      area,
      color: AREA_COLORS[area] || "#94A3B8",
      attuale: sum(conImporto.filter((item) => item.area === area && item.data_scadenza?.startsWith(mese))),
      precedente: sum(conImporto.filter((item) => item.area === area && item.data_scadenza?.startsWith(mesePrima))),
    }))
    .filter((riga) => riga.attuale > 0 || riga.precedente > 0)
    .sort((a, b) => b.attuale - a.attuale);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Statistiche" title="Spese" description="Dove vanno i tuoi soldi, mese per mese.">
        <div className="scroll-x flex max-w-full rounded-full glass-fill p-1 text-[13px] font-medium">
          {RANGES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => scegliPeriodo(value)}
              className={cn(
                "press shrink-0 whitespace-nowrap rounded-full px-3.5 py-2",
                range === value ? "glass-lens text-foreground" : "text-muted-foreground"
              )}
            >
              {value === 1 ? "1 mese" : `${value} mesi`}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Questo mese" value={formatEuro(totaleMese)} hint="spese previste" delta={delta} onClick={() => apri(1)} />
        <StatTile label={`Media ${mesi.length} mesi`} value={formatEuro(media)} hint="al mese" onClick={() => apri(mesi.length)} />
        <StatTile label="Totale anno" value={formatEuro(totaleAnno)} hint={anno} onClick={() => apri(12)} />
        <DaPagare label="Ancora da pagare" tone="warn" items={items} onChange={reload} />
      </div>

      <Link to="/statistiche" className="card-surface press flex items-center gap-3 p-4">
        <ChartColumn className="h-5 w-5 shrink-0 text-brand" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-foreground">Statistiche approfondite</span>
          <span className="block text-xs text-muted-foreground">Negozi, abitudini, confronti e previsioni</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </Link>

      {unMese ? (
        <div ref={grafico} className="flex scroll-mt-20 items-center justify-between">
          <Button variant="outline" size="icon" aria-label="Mese prima" disabled={mese <= primoMese} onClick={() => scegliPeriodo(1, mesePrima)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <p className="font-display text-base font-bold capitalize">{periodo}</p>
          <Button variant="outline" size="icon" aria-label="Mese dopo" disabled={mese >= meseCorrente} onClick={() => scegliPeriodo(1, shiftMonth(mese, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      ) : null}

      <div ref={unMese ? undefined : grafico} className="grid scroll-mt-20 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TrendAreaChart data={serie} sub={unMese ? "Giorno per giorno" : periodo} ogni={unMese ? "al giorno" : "al mese"} />
        </div>
        <AreaDonut items={perArea} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {unMese ? null : (
          <div className="lg:col-span-2">
            <MonthlyStackedChart data={stacked} legenda={legenda} sub={`${periodo} · altezza = spesa del mese, colori = aree`} />
          </div>
        )}
        <MonthCompareCard
          mese={nomeMese(mese)}
          precedente={nomeMese(mesePrima)}
          totale={totaleDi(mese)}
          precedenteTotale={totaleDi(mesePrima)}
          righe={confronto}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CategoryRanking items={perCategoria} />
        {unMese ? null : (
          <SpendBarsCard
            values={serieCasa}
            labels={mesi.map(({ label }) => label)}
            title="Spese casa"
            sub={`${periodo} · solo area Casa`}
          />
        )}
      </div>

      {unMese ? (
        <RecordCard title="Tutte le spese del mese" subtitle={`${delMese.length} ${delMese.length === 1 ? "voce" : "voci"}, dalla più recente`}>
          {delMese.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted-foreground">Nessuna spesa in questo mese.</p> : null}
          {delMese.slice(0, quante).map((item) => (
            <ScadenzaRow
              key={item.id}
              item={item}
              onToggle={toggle}
              onEdit={() => setDialog({ open: true, initial: item })}
              onDelete={() => remove(item)}
            />
          ))}
        </RecordCard>
      ) : null}
      {delMese.length > quante ? (
        <Button variant="outline" className="w-full" onClick={() => setQuante(quante + PAGINA)}>
          Mostra altre ({delMese.length - quante})
        </Button>
      ) : null}

      <ScadenzaDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        initial={dialog.initial}
        onSaved={reload}
      />

      {loading ? <p className="text-center text-xs text-muted-foreground">Caricamento…</p> : null}
    </div>
  );
}