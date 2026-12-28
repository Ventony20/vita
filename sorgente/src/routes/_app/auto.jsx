import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { daysUntil, dueLabel, formatDate, formatEuro, sum, todayISO } from "@/lib/vita";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import RecordCard from "@/components/common/RecordCard";
import EmptyState from "@/components/common/EmptyState";
import RowActions from "@/components/common/RowActions";
import { Button } from "@/components/ui/button";
import { Car, Plus, Wrench } from "lucide-react";
import ScadenzaRow from "@/components/scadenze/ScadenzaRow";
import ScadenzaDialog from "@/components/scadenze/ScadenzaDialog";
import ManutenzioneRow from "@/components/manutenzioni/ManutenzioneRow";
import ManutenzioneDialog from "@/components/manutenzioni/ManutenzioneDialog";
import VeicoloDialog from "@/components/veicoli/VeicoloDialog";

export const Route = createFileRoute("/_app/auto")({
  component: AutoPage,
});

function ScadenzaVeicolo({ label, data }) {
  if (!data) return null;
  const giorni = daysUntil(data);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border py-2 first:border-t-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-medium text-foreground">
        {formatDate(data)}
        <span
          className={cn(
            "ml-1.5 font-medium",
            giorni < 0 ? "text-destructive" : giorni <= 30 ? "text-amber-400" : "text-muted-foreground"
          )}
        >
          · {dueLabel(giorni)}
        </span>
      </span>
    </div>
  );
}

function AutoPage() {
  const veicoli = useCollection("Veicolo", {}, { sort: "-created_date" });
  const scadenze = useCollection("Scadenza", { area: "Auto" }, { sort: "data_scadenza" });
  const manutenzioni = useCollection("Manutenzione", { area: "Auto" }, { sort: "-data" });

  const [veicoloDialog, setVeicoloDialog] = useState({ open: false, initial: null });
  const [scadenzaDialog, setScadenzaDialog] = useState({ open: false, initial: null });
  const [manutenzioneDialog, setManutenzioneDialog] = useState({ open: false, initial: null });

  const oggi = todayISO();
  const aperte = scadenze.items.filter((item) => item.stato !== "Pagato");
  const prossimaAssicurazione = veicoli.items
    .map((veicolo) => veicolo.assicurazione_scadenza)
    .filter((data) => data && data >= oggi)
    .sort()[0];

  async function toggleScadenza(item) {
    const paid = item.stato === "Pagato";
    await dati.Scadenza.update(item.id, {
      stato: paid ? "Da pagare" : "Pagato",
      data_pagamento: paid ? "" : oggi,
    });
    await scadenze.reload();
  }

  async function removeVeicolo(item) {
    await dati.Veicolo.delete(item.id);
    toast.success("Veicolo eliminato");
    await veicoli.reload();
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
      <PageHeader eyebrow="Bollo, assicurazione, tagliandi" title="Auto" description="Le scadenze del tuo veicolo, sempre a portata di mano.">
        <Button variant="outline" onClick={() => setManutenzioneDialog({ open: true, initial: null })}>
          <Wrench className="mr-2 h-4 w-4" />
          Manutenzione
        </Button>
        <Button onClick={() => setVeicoloDialog({ open: true, initial: null })}>
          <Plus className="mr-2 h-4 w-4" />
          Nuovo veicolo
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Da pagare" value={formatEuro(sum(aperte))} hint={`${aperte.length} voci aperte`} />
        <StatTile
          label="Assicurazione"
          value={prossimaAssicurazione ? formatDate(prossimaAssicurazione) : "—"}
          hint={prossimaAssicurazione ? dueLabel(daysUntil(prossimaAssicurazione)) : "da impostare"}
          tone="warn"
        />
        <StatTile label="Veicoli" value={veicoli.items.length} hint="registrati" />
      </div>

      {veicoli.items.map((veicolo) => (
        <section key={veicolo.id} className="card-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-400">
                <Car className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight">{veicolo.nome}</h2>
                <p className="text-xs text-muted-foreground">
                  {[veicolo.targa, veicolo.km ? `${veicolo.km.toLocaleString("it-IT")} km` : null]
                    .filter(Boolean)
                    .join(" · ") || "Nessun dettaglio"}
                </p>
              </div>
            </div>
            <RowActions
              onEdit={() => setVeicoloDialog({ open: true, initial: veicolo })}
              onDelete={() => removeVeicolo(veicolo)}
            />
          </div>

          <div className="mt-4">
            <ScadenzaVeicolo label="Bollo" data={veicolo.bollo_scadenza} />
            <ScadenzaVeicolo
              label={veicolo.assicurazione_compagnia ? `Assicurazione · ${veicolo.assicurazione_compagnia}` : "Assicurazione"}
              data={veicolo.assicurazione_scadenza}
            />
            <ScadenzaVeicolo label="Revisione" data={veicolo.revisione_scadenza} />
          </div>

          {veicolo.note ? <p className="mt-3 text-xs text-muted-foreground">{veicolo.note}</p> : null}
        </section>
      ))}

      {!veicoli.loading && veicoli.items.length === 0 ? (
        <div className="card-surface">
          <EmptyState
            icon={Car}
            title="Nessun veicolo"
            description="Aggiungi la tua auto per tenere sotto controllo bollo, assicurazione e revisione."
            action={
              <Button size="sm" onClick={() => setVeicoloDialog({ open: true, initial: null })}>
                Aggiungi veicolo
              </Button>
            }
          />
        </div>
      ) : null}

      <RecordCard title="Spese auto" subtitle="Bollo, assicurazione, carburante">
        {scadenze.items.length === 0 ? (
          <EmptyState
            icon={Car}
            title="Nessuna spesa registrata"
            description="Aggiungi bollo o assicurazione per ricevere il promemoria."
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

      <RecordCard title="Manutenzioni" subtitle="Tagliandi, gomme, riparazioni">
        {manutenzioni.items.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="Nessun intervento registrato"
            description="Annota tagliandi e riparazioni con la prossima scadenza."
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

      <VeicoloDialog
        open={veicoloDialog.open}
        onOpenChange={(open) => setVeicoloDialog((prev) => ({ ...prev, open }))}
        initial={veicoloDialog.initial}
        onSaved={veicoli.reload}
      />
      <ScadenzaDialog
        open={scadenzaDialog.open}
        onOpenChange={(open) => setScadenzaDialog((prev) => ({ ...prev, open }))}
        initial={scadenzaDialog.initial}
        defaultArea="Auto"
        onSaved={scadenze.reload}
      />
      <ManutenzioneDialog
        open={manutenzioneDialog.open}
        onOpenChange={(open) => setManutenzioneDialog((prev) => ({ ...prev, open }))}
        initial={manutenzioneDialog.initial}
        defaultArea="Auto"
        onSaved={manutenzioni.reload}
      />
    </div>
  );
}