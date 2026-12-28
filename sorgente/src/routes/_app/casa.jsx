import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { formatEuro, sum, todayISO } from "@/lib/vita";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import RecordCard from "@/components/common/RecordCard";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Home, Plus, Wrench } from "lucide-react";
import ScadenzaRow from "@/components/scadenze/ScadenzaRow";
import ScadenzaDialog from "@/components/scadenze/ScadenzaDialog";
import ManutenzioneRow from "@/components/manutenzioni/ManutenzioneRow";
import ManutenzioneDialog from "@/components/manutenzioni/ManutenzioneDialog";

export const Route = createFileRoute("/_app/casa")({
  component: CasaPage,
});

function CasaPage() {
  const scadenze = useCollection("Scadenza", { area: "Casa" }, { sort: "data_scadenza" });
  const manutenzioni = useCollection("Manutenzione", { area: "Casa" }, { sort: "-data" });

  const [scadenzaDialog, setScadenzaDialog] = useState({ open: false, initial: null });
  const [manutenzioneDialog, setManutenzioneDialog] = useState({ open: false, initial: null });

  const oggi = todayISO();
  const mese = oggi.slice(0, 7);
  const aperte = scadenze.items.filter((item) => item.stato !== "Pagato");
  const prossime = manutenzioni.items.filter((item) => item.prossima_data && item.prossima_data >= oggi);

  async function toggleScadenza(item) {
    const paid = item.stato === "Pagato";
    await dati.Scadenza.update(item.id, {
      stato: paid ? "Da pagare" : "Pagato",
      data_pagamento: paid ? "" : oggi,
    });
    await scadenze.reload();
  }

  async function removeScadenza(item) {
    await dati.Scadenza.delete(item.id);
    toast.success("Scadenza eliminata");
    await scadenze.reload();
  }

  async function removeManutenzione(item) {
    await dati.Manutenzione.delete(item.id);
    toast.success("Manutenzione eliminata");
    await manutenzioni.reload();
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Affitto, bollette, impianti" title="Casa" description="Tutto quello che riguarda la tua casa.">
        <Button variant="outline" onClick={() => setManutenzioneDialog({ open: true, initial: null })}>
          <Wrench className="mr-2 h-4 w-4" />
          Manutenzione
        </Button>
        <Button onClick={() => setScadenzaDialog({ open: true, initial: null })}>
          <Plus className="mr-2 h-4 w-4" />
          Nuova spesa
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Da pagare" value={formatEuro(sum(aperte))} hint={`${aperte.length} voci aperte`} />
        <StatTile
          label="Questo mese"
          value={formatEuro(sum(scadenze.items.filter((item) => item.data_scadenza?.startsWith(mese))))}
          hint="bollette e affitto"
        />
        <StatTile label="Manutenzioni" value={prossime.length} hint="programmate" tone="brand" />
      </div>

      <RecordCard title="Bollette e scadenze" subtitle="Affitto, utenze, condominio">
        {scadenze.loading ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">Caricamento…</div>
        ) : scadenze.items.length === 0 ? (
          <EmptyState
            icon={Home}
            title="Nessuna spesa di casa"
            description="Aggiungi affitto, luce, gas o condominio per non dimenticarti nulla."
            action={
              <Button size="sm" onClick={() => setScadenzaDialog({ open: true, initial: null })}>
                Aggiungi spesa
              </Button>
            }
          />
        ) : (
          scadenze.items.map((item) => (
            <ScadenzaRow
              key={item.id}
              item={item}
              onToggle={toggleScadenza}
              onEdit={() => setScadenzaDialog({ open: true, initial: item })}
              onDelete={() => removeScadenza(item)}
            />
          ))
        )}
      </RecordCard>

      <RecordCard title="Manutenzioni" subtitle="Caldaia, impianti, piccoli lavori">
        {manutenzioni.loading ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">Caricamento…</div>
        ) : manutenzioni.items.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="Nessuna manutenzione registrata"
            description="Tieni traccia del controllo caldaia e dei lavori fatti in casa."
            action={
              <Button size="sm" onClick={() => setManutenzioneDialog({ open: true, initial: null })}>
                Aggiungi manutenzione
              </Button>
            }
          />
        ) : (
          manutenzioni.items.map((item) => (
            <ManutenzioneRow
              key={item.id}
              item={item}
              onEdit={() => setManutenzioneDialog({ open: true, initial: item })}
              onDelete={() => removeManutenzione(item)}
            />
          ))
        )}
      </RecordCard>

      <ScadenzaDialog
        open={scadenzaDialog.open}
        onOpenChange={(open) => setScadenzaDialog((prev) => ({ ...prev, open }))}
        initial={scadenzaDialog.initial}
        defaultArea="Casa"
        onSaved={scadenze.reload}
      />
      <ManutenzioneDialog
        open={manutenzioneDialog.open}
        onOpenChange={(open) => setManutenzioneDialog((prev) => ({ ...prev, open }))}
        initial={manutenzioneDialog.initial}
        defaultArea="Casa"
        onSaved={manutenzioni.reload}
      />
    </div>
  );
}