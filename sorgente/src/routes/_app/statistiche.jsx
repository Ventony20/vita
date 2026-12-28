import { useMemo, useState } from "react";
import { ChartColumn } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { useCollection } from "@/hooks/use-collection";
import { elencoPeriodi, nelTratto, preparaSpese } from "@/lib/statistiche";
import { todayISO } from "@/lib/vita";
import EmptyState from "@/components/common/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import Dettaglio from "@/components/statistiche/Dettaglio";
import Dove from "@/components/statistiche/Dove";
import Previsioni from "@/components/statistiche/Previsioni";
import Quando from "@/components/statistiche/Quando";
import Riepilogo from "@/components/statistiche/Riepilogo";
import Vita from "@/components/statistiche/Vita";
import { Scelte, dataPiena } from "@/components/statistiche/pezzi";

export const Route = createFileRoute("/_app/statistiche")({
  component: StatistichePage,
});

const VISTE = [
  { id: "riepilogo", nome: "Riepilogo", Vista: Riepilogo },
  { id: "dove", nome: "Dove", Vista: Dove },
  { id: "quando", nome: "Quando", Vista: Quando },
  { id: "previsioni", nome: "Previsioni", Vista: Previsioni },
  { id: "vita", nome: "Vita", Vista: Vita },
];

function StatistichePage() {
  const { items: voci, loading } = useCollection("Scadenza", {}, { sort: "data_scadenza" });
  const [vista, setVista] = useState("riepilogo");
  const [periodo, setPeriodo] = useState("12");
  const [scelta, setScelta] = useState(null);

  const oggi = todayISO();
  const spese = useMemo(() => preparaSpese(voci, oggi), [voci, oggi]);
  const periodi = useMemo(() => elencoPeriodi(spese, oggi), [spese, oggi]);
  const tratto = periodi.find((p) => p.id === periodo);
  const righe = useMemo(() => nelTratto(spese, tratto), [spese, tratto]);
  const prima = useMemo(() => nelTratto(spese, tratto.confronto), [spese, tratto]);

  const { Vista } = VISTE.find((v) => v.id === vista);
  const senzaSpese = vista !== "vita" && vista !== "previsioni" && righe.length === 0;

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Tutti i tuoi numeri" title="Statistiche" />

      <Scelte etichetta="Cosa guardare" opzioni={VISTE} valore={vista} onChange={setVista} />
      {vista === "previsioni" ? null : (
        <div className="space-y-2">
          <Scelte etichetta="Periodo" opzioni={periodi} valore={periodo} onChange={setPeriodo} />
          <p className={spese.length ? "px-1 text-xs text-muted-foreground" : "hidden"}>
            Dal {dataPiena(tratto.da)} al {dataPiena(tratto.a)}
            {tratto.confronto ? `, confrontato con ${dataPiena(tratto.confronto.da)} – ${dataPiena(tratto.confronto.a)}` : ""}
          </p>
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Caricamento…</p>
      ) : senzaSpese ? (
        <div className="card-surface">
          <EmptyState icon={ChartColumn} title="Nessuna spesa in questo periodo" description="Scegli un periodo più lungo, oppure aggiungi le spese." />
        </div>
      ) : (
        <Vista voci={voci} spese={spese} righe={righe} prima={prima} tratto={tratto} oggi={oggi} apri={setScelta} />
      )}

      <Dettaglio scelta={scelta} chiudi={() => setScelta(null)} oggi={oggi} />
    </div>
  );
}
