import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { formatEuro, todayISO } from "@/lib/vita";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import RecordCard from "@/components/common/RecordCard";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Plus, Repeat } from "lucide-react";
import ScadenzaRow from "@/components/scadenze/ScadenzaRow";
import ScadenzaDialog from "@/components/scadenze/ScadenzaDialog";

export const Route = createFileRoute("/_app/abbonamenti")({
  component: AbbonamentiPage,
});

const FATTORE_MENSILE = {
  Mensile: 1,
  Bimestrale: 0.5,
  Trimestrale: 1 / 3,
  Semestrale: 1 / 6,
  Annuale: 1 / 12,
};

function AbbonamentiPage() {
  const { items, loading, reload } = useCollection("Scadenza", { area: "Abbonamenti" }, { sort: "data_scadenza" });
  const [dialog, setDialog] = useState({ open: false, initial: null });

  const oggi = todayISO();
  const mensile = items.reduce(
    (totale, item) => totale + Number(item.importo || 0) * (FATTORE_MENSILE[item.ricorrenza] ?? 0),
    0
  );
  const annuo = mensile * 12;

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
    toast.success("Abbonamento eliminato");
    await reload();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Costi ricorrenti"
        title="Subscriptions"
        description="Quanto ti costano ogni mese i servizi attivi."
      >
        <Button onClick={() => setDialog({ open: true, initial: null })}>
          <Plus className="mr-2 h-4 w-4" />
          Nuovo abbonamento
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Costo mensile" value={formatEuro(mensile, 2)} hint="media normalizzata" tone="brand" />
        <StatTile label="Costo annuo" value={formatEuro(annuo)} hint="proiezione 12 mesi" />
        <StatTile label="Subscriptions" value={items.length} hint="attivi" />
      </div>

      <RecordCard title="I tuoi abbonamenti" subtitle="Spunta il pagamento quando rinnovi">
        {loading ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">Caricamento…</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Repeat}
            title="Nessun abbonamento"
            description="Streaming, palestra, telefono: aggiungili per sapere quanto spendi ogni mese."
            action={
              <Button size="sm" onClick={() => setDialog({ open: true, initial: null })}>
                Aggiungi abbonamento
              </Button>
            }
          />
        ) : (
          items.map((item) => (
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

      <ScadenzaDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        initial={dialog.initial}
        defaultArea="Abbonamenti"
        onSaved={reload}
      />
    </div>
  );
}