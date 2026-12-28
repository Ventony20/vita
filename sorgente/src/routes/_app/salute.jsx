import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { daysUntil, dueLabel, formatDate, todayISO } from "@/lib/vita";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import RecordCard from "@/components/common/RecordCard";
import EmptyState from "@/components/common/EmptyState";
import { RecordRow } from "@/components/common/RecordCard";
import RowActions from "@/components/common/RowActions";
import { Button } from "@/components/ui/button";
import { HeartPulse, Plus } from "lucide-react";
import VisitaDialog from "@/components/salute/VisitaDialog";

export const Route = createFileRoute("/_app/salute")({
  component: SalutePage,
});

function VisitaRow({ item, onEdit, onDelete }) {
  const giorni = item.prossima_data ? daysUntil(item.prossima_data) : null;
  return (
    <RecordRow
      leading={
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-400">
          <HeartPulse className="h-4 w-4" />
        </span>
      }
      title={item.titolo}
      meta={[item.tipo, item.medico, item.struttura, item.data ? formatDate(item.data) : null]
        .filter(Boolean)
        .join(" · ")}
      right={
        <>
          {item.prossima_data ? (
            <>
              <p
                className={cn(
                  "text-xs font-medium",
                  giorni !== null && giorni < 0 ? "text-destructive" : "text-muted-foreground"
                )}
              >
                controllo {dueLabel(giorni)}
              </p>
              <p className="text-[11px] text-muted-foreground">{formatDate(item.prossima_data)}</p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{item.data ? formatDate(item.data) : "—"}</p>
          )}
        </>
      }
      actions={<RowActions onEdit={onEdit} onDelete={onDelete} />}
    />
  );
}

function SalutePage() {
  const visite = useCollection("Visita", {}, { sort: "-data" });
  const [dialog, setDialog] = useState({ open: false, initial: null });

  const oggi = todayISO();
  const inProgramma = visite.items.filter(
    (item) => (item.data && item.data >= oggi) || (item.prossima_data && item.prossima_data >= oggi)
  );
  const storico = visite.items.filter((item) => !inProgramma.includes(item));
  const prossimoControllo = visite.items
    .map((item) => item.prossima_data)
    .filter((data) => data && data >= oggi)
    .sort()[0];

  async function remove(item) {
    await dati.Visita.delete(item.id);
    toast.success("Visita eliminata");
    await visite.reload();
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Visite, esami, controlli" title="Salute" description="Il tuo storico clinico e i prossimi controlli.">
        <Button onClick={() => setDialog({ open: true, initial: null })}>
          <Plus className="mr-2 h-4 w-4" />
          Nuova visita
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="In programma" value={inProgramma.length} hint="visite e controlli" />
        <StatTile
          label="Prossimo controllo"
          value={prossimoControllo ? formatDate(prossimoControllo) : "—"}
          hint={prossimoControllo ? dueLabel(daysUntil(prossimoControllo)) : "nessuno fissato"}
          tone="brand"
        />
        <StatTile label="Visite registrate" value={visite.items.length} hint="totale" />
      </div>

      <RecordCard title="In programma" subtitle="Visite future e controlli periodici">
        {visite.loading ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">Caricamento…</div>
        ) : inProgramma.length === 0 ? (
          <EmptyState
            icon={HeartPulse}
            title="Nessun appuntamento in vista"
            description="Aggiungi una visita o imposta il prossimo controllo periodico."
            action={
              <Button size="sm" onClick={() => setDialog({ open: true, initial: null })}>
                Aggiungi visita
              </Button>
            }
          />
        ) : (
          inProgramma.map((item) => (
            <VisitaRow
              key={item.id}
              item={item}
              onEdit={() => setDialog({ open: true, initial: item })}
              onDelete={() => remove(item)}
            />
          ))
        )}
      </RecordCard>

      {storico.length > 0 ? (
        <RecordCard title="Storico" subtitle="Visite ed esami passati">
          {storico.map((item) => (
            <VisitaRow
              key={item.id}
              item={item}
              onEdit={() => setDialog({ open: true, initial: item })}
              onDelete={() => remove(item)}
            />
          ))}
        </RecordCard>
      ) : null}

      <VisitaDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        initial={dialog.initial}
        onSaved={visite.reload}
      />
    </div>
  );
}