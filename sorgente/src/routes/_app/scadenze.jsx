import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { areaMeta, AREE, formatEuro, sum, todayISO } from "@/lib/vita";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import DaPagare from "@/components/scadenze/DaPagare";
import RecordCard from "@/components/common/RecordCard";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarClock, CalendarPlus, Plus } from "lucide-react";
import { downloadDeadlinesICS } from "@/lib/ics";
import ScadenzaRow from "@/components/scadenze/ScadenzaRow";
import ScadenzaDialog from "@/components/scadenze/ScadenzaDialog";

export const Route = createFileRoute("/_app/scadenze")({
  component: ScadenzePage,
});

const FILTRI = [
  { value: "Da pagare", label: "Da pagare" },
  { value: "Pagate", label: "Pagate" },
  { value: "Tutte", label: "Tutte" },
];

// con anni di spese la lista si mostra a pezzi
const PAGINA = 60;

function ScadenzePage() {
  const { items, loading, reload } = useCollection("Scadenza", {}, { sort: "data_scadenza" });
  const [stato, setStato] = useState("Da pagare");
  const [area, setArea] = useState("Tutte");
  const [quante, setQuante] = useState(PAGINA);
  const [dialog, setDialog] = useState({ open: false, initial: null });

  const oggi = todayISO();
  const mese = oggi.slice(0, 7);
  const aperte = items.filter((item) => item.stato !== "Pagato");

  const visible = items.filter((item) => {
    if (stato === "Da pagare" && item.stato === "Pagato") return false;
    if (stato === "Pagate" && item.stato !== "Pagato") return false;
    if (area !== "Tutte" && item.area !== area) return false;
    return true;
  });

  // quello da pagare parte dal più urgente, il resto dal più recente
  if (stato !== "Da pagare") visible.reverse();

  async function toggle(item) {
    const paid = item.stato === "Pagato";
    await dati.Scadenza.update(item.id, {
      stato: paid ? "Da pagare" : "Pagato",
      data_pagamento: paid ? "" : oggi,
    });
    await reload();
  }

  async function remove(item) {
    await dati.Scadenza.delete(item.id);
    toast.success("Scadenza eliminata");
    await reload();
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Tutto in un elenco" title="Scadenze" description="Bollette, bolli, assicurazioni e tutto ciò che ha una data.">
        <Button
          variant="outline"
          onClick={() => downloadDeadlinesICS(aperte)}
          disabled={aperte.length === 0}
          title="Aggiungi le scadenze aperte al Calendario di iPhone"
        >
          <CalendarPlus className="mr-2 h-4 w-4" />
          In Calendario
        </Button>
        <Button onClick={() => setDialog({ open: true, initial: null })}>
          <Plus className="mr-2 h-4 w-4" />
          Nuova scadenza
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <DaPagare items={items} onChange={reload} />
        <StatTile
          label="In ritardo"
          value={aperte.filter((item) => item.data_scadenza < oggi).length}
          tone="danger"
          hint="da sistemare subito"
        />
        <StatTile
          label="Questo mese"
          value={formatEuro(sum(items.filter((item) => item.data_scadenza?.startsWith(mese))))}
          hint="totale previsto"
        />
      </div>

      <div className="scroll-x -mx-4 -mb-3 !mt-2 flex items-center gap-2 px-4 py-3 md:mx-0 md:px-0">
        {FILTRI.map((filtro) => (
          <button
            key={filtro.value}
            type="button"
            onClick={() => {
              setStato(filtro.value);
              setQuante(PAGINA);
            }}
            className={
              stato === filtro.value
                ? "glass-tint press shrink-0 whitespace-nowrap rounded-full bg-primary px-3.5 py-2 text-[13px] font-semibold text-primary-foreground"
                : "glass-fill press shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-medium text-muted-foreground hover:text-foreground"
            }
          >
            {filtro.label}
          </button>
        ))}
        <div className="ml-auto w-[150px] shrink-0">
          <Select value={area} onValueChange={(valore) => {
              setArea(valore);
              setQuante(PAGINA);
            }}>
            <SelectTrigger className="h-9 rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Tutte">Tutte le aree</SelectItem>
              {AREE.map((option) => (
                <SelectItem key={option} value={option}>
                  {areaMeta(option).label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <RecordCard>
        {loading ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">Caricamento…</div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="Nessuna scadenza"
            description="Aggiungi la prima scadenza: bolletta, bollo, affitto o visita."
            action={
              <Button size="sm" onClick={() => setDialog({ open: true, initial: null })}>
                Aggiungi scadenza
              </Button>
            }
          />
        ) : (
          visible.slice(0, quante).map((item) => (
            <ScadenzaRow
              key={item.id}
              item={item}
              onToggle={toggle}
              onEdit={() => setDialog({ open: true, initial: item })}
              onDelete={() => remove(item)}
            />
          ))
        )}
      </RecordCard>
      {visible.length > quante ? (
        <Button variant="outline" className="w-full" onClick={() => setQuante(quante + PAGINA)}>
          Mostra altre ({visible.length - quante})
        </Button>
      ) : null}

      <ScadenzaDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        initial={dialog.initial}
        onSaved={reload}
      />
    </div>
  );
}