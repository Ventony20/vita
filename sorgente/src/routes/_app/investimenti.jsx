import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { formatDate, formatEuro } from "@/lib/vita";
import PageHeader from "@/components/common/PageHeader";
import StatTile from "@/components/common/StatTile";
import RecordCard, { RecordRow } from "@/components/common/RecordCard";
import EmptyState from "@/components/common/EmptyState";
import RowActions from "@/components/common/RowActions";
import InvestimentoDialog from "@/components/investimenti/InvestimentoDialog";
import { Button } from "@/components/ui/button";
import { Plus, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_app/investimenti")({
  component: InvestimentiPage,
});

const giorno = (data) => formatDate(data, { year: "numeric" });

function InvestimentiPage() {
  const saldi = useCollection("Saldo", {}, { sort: "-data" });
  const titoli = useCollection("Titolo", {}, { sort: "nome" });
  const [dialog, setDialog] = useState({ open: false, tipo: "Saldo", initial: null });
  const apri = (tipo, initial = null) => setDialog({ open: true, tipo, initial });

  const [ultimo, prima] = saldi.items;
  const differenza = ultimo && prima ? ultimo.investimenti - prima.investimenti : null;

  async function remove(tipo, item) {
    await dati[tipo].delete(item.id);
    toast.success(tipo === "Saldo" ? "Saldo eliminato" : "Titolo eliminato");
    await (tipo === "Saldo" ? saldi : titoli).reload();
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Portafoglio e liquidità" title="Investimenti" description="Quanto hai, separato dalle spese. I valori si aggiornano quando li inserisci.">
        <Button onClick={() => apri("Saldo")}>
          <Plus className="mr-2 h-4 w-4" />
          Nuovo saldo
        </Button>
      </PageHeader>

      {ultimo ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <StatTile
            label="Portafoglio"
            value={formatEuro(ultimo.investimenti, 2)}
            hint={
              differenza === null
                ? `al ${giorno(ultimo.data)}`
                : `${differenza >= 0 ? "+" : "−"}${formatEuro(Math.abs(differenza), 2)} dal ${formatDate(prima.data)}`
            }
            tone="brand"
          />
          <StatTile label="Liquidità" value={formatEuro(ultimo.liquidita, 2)} hint={`al ${giorno(ultimo.data)}`} />
          <StatTile label="Totale" value={formatEuro(ultimo.investimenti + ultimo.liquidita, 2)} hint="portafoglio e liquidità" />
        </div>
      ) : null}

      <RecordCard
        title="Titoli"
        subtitle="Quello che possiedi"
        action={
          <Button size="sm" variant="outline" onClick={() => apri("Titolo")}>
            <Plus className="mr-1.5 h-4 w-4" />
            Titolo
          </Button>
        }
      >
        {titoli.items.length === 0 ? (
          <EmptyState icon={TrendingUp} title="Nessun titolo" description="Aggiungi azioni, ETF o fondi che possiedi." />
        ) : (
          titoli.items.map((item) => (
            <RecordRow
              key={item.id}
              title={item.nome}
              right={
                typeof item.valore === "number" ? (
                  <p className="tabular text-sm font-semibold text-foreground">{formatEuro(item.valore, 2)}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">valore non inserito</p>
                )
              }
              actions={<RowActions onEdit={() => apri("Titolo", item)} onDelete={() => remove("Titolo", item)} />}
            />
          ))
        )}
      </RecordCard>

      {saldi.items.length > 0 ? (
        <RecordCard title="Storico" subtitle="Portafoglio e liquidità nel tempo">
          {saldi.items.map((item) => (
            <RecordRow
              key={item.id}
              title={giorno(item.data)}
              meta={`Liquidità ${formatEuro(item.liquidita, 2)}`}
              right={<p className="tabular text-sm font-semibold text-foreground">{formatEuro(item.investimenti, 2)}</p>}
              actions={<RowActions onEdit={() => apri("Saldo", item)} onDelete={() => remove("Saldo", item)} />}
            />
          ))}
        </RecordCard>
      ) : null}

      <InvestimentoDialog
        tipo={dialog.tipo}
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        initial={dialog.initial}
        onSaved={() => Promise.all([saldi.reload(), titoli.reload()])}
      />
    </div>
  );
}
