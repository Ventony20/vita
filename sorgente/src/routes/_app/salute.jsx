import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { daysUntil, dueLabel, formatDate, todayISO } from "@/lib/vita";
import { MISURE, media, nomeEsteso, testoMisura } from "@/lib/salute";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import RecordCard from "@/components/common/RecordCard";
import EmptyState from "@/components/common/EmptyState";
import { RecordRow } from "@/components/common/RecordCard";
import RowActions from "@/components/common/RowActions";
import { Button } from "@/components/ui/button";
import { CalendarPlus, ChartColumn, HeartPulse, Plus } from "lucide-react";
import { downloadDeadlinesICS } from "@/lib/ics";
import CollegaSalute from "@/components/salute/CollegaSalute";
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

// quelle che si guardano più spesso; tutte le altre sono in Statistiche
const IN_VISTA = ["passi", "sonno", "battito", "peso", "energia", "distanza", "esercizio", "hrv", "ossigeno"];

/** L'ultimo valore di ogni misura principale arrivata dall'app Salute. */
function DatiSalute({ misure }) {
  if (!misure.length) return null;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {IN_VISTA.map((campo) => {
          const misura = MISURE.find((m) => m.campo === campo);
          const ultima = misure.find((r) => typeof r[campo] === "number");
          if (!ultima) return null;
          const settimana = misure.filter((r) => typeof r[campo] === "number" && daysUntil(r.data) > -7).map((r) => r[campo]);
          return (
            <StatTile
              key={campo}
              label={nomeEsteso(misura)}
              value={testoMisura(misura, ultima[campo])}
              hint={`${formatDate(ultima.data)}${settimana.length > 1 ? ` · media 7 giorni ${testoMisura(misura, media(settimana))}` : ""}`}
            />
          );
        })}
      </div>
      <Button asChild variant="outline" className="w-full">
        <Link to="/statistiche" search={{ vista: "salute" }}>
          <ChartColumn className="mr-2 h-4 w-4" />
          Tutte le statistiche di Salute
        </Link>
      </Button>
    </div>
  );
}

function SalutePage() {
  const visite = useCollection("Visita", {}, { sort: "-data" });
  const misure = useCollection("Misura", {}, { sort: "-data" });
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

  function inCalendario() {
    const evento = (item, tipo, data) => ({
      id: `${item.id}-${tipo}`,
      titolo: tipo === "controllo" ? `Controllo: ${item.titolo}` : item.titolo,
      data_scadenza: data,
      area: "Salute",
      categoria: item.medico,
      fornitore: item.struttura,
      appuntamento: true,
    });
    const eventi = inProgramma.flatMap((item) => [
      ...(item.data >= oggi ? [evento(item, "visita", item.data)] : []),
      ...(item.prossima_data >= oggi ? [evento(item, "controllo", item.prossima_data)] : []),
    ]);
    return downloadDeadlinesICS(eventi, "vita-visite.ics");
  }

  async function remove(item) {
    await dati.Visita.delete(item.id);
    toast.success("Visita eliminata");
    await visite.reload();
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Visite, esami, controlli" title="Salute" description="Il tuo storico clinico e i prossimi controlli.">
        <Button variant="outline" onClick={inCalendario} disabled={inProgramma.length === 0} title="Aggiungi visite e controlli al Calendario di iPhone">
          <CalendarPlus className="mr-2 h-4 w-4" />
          In Calendario
        </Button>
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

      <DatiSalute misure={misure.items} />

      {misure.loading ? null : <CollegaSalute vuoto={misure.items.length === 0} onSaved={misure.reload} />}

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