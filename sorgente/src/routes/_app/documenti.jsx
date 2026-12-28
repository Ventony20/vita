import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { daysUntil, dueLabel, formatDate } from "@/lib/vita";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/common/PageHeader";
import RecordCard, { RecordRow } from "@/components/common/RecordCard";
import EmptyState from "@/components/common/EmptyState";
import RowActions from "@/components/common/RowActions";
import { Button } from "@/components/ui/button";
import { FileText, Plus } from "lucide-react";
import DocumentoDialog from "@/components/documenti/DocumentoDialog";

export const Route = createFileRoute("/_app/documenti")({
  component: DocumentiPage,
});

function DocumentiPage() {
  const { items, loading, reload } = useCollection("Documento", {}, { sort: "data_scadenza" });
  const [dialog, setDialog] = useState({ open: false, initial: null });

  async function remove(item) {
    await dati.Documento.delete(item.id);
    toast.success("Documento eliminato");
    await reload();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Cassaforte personale"
        title="Documenti"
        description="Carta d'identità, patente, passaporto: quando scadono."
      >
        <Button onClick={() => setDialog({ open: true, initial: null })}>
          <Plus className="mr-2 h-4 w-4" />
          Nuovo documento
        </Button>
      </PageHeader>

      <RecordCard title="I tuoi documenti" subtitle="Ordinati per scadenza">
        {loading ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">Caricamento…</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Nessun documento"
            description="Registra i documenti con la data di scadenza per non farti trovare impreparato."
            action={
              <Button size="sm" onClick={() => setDialog({ open: true, initial: null })}>
                Aggiungi documento
              </Button>
            }
          />
        ) : (
          items.map((item) => {
            const giorni = item.data_scadenza ? daysUntil(item.data_scadenza) : null;
            return (
              <RecordRow
                key={item.id}
                leading={
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-400">
                    <FileText className="h-4 w-4" />
                  </span>
                }
                title={item.tipo}
                meta={[item.numero, item.ente].filter(Boolean).join(" · ") || "Nessun dettaglio"}
                right={
                  <>
                    <p
                      className={cn(
                        "text-xs font-medium",
                        giorni === null
                          ? "text-muted-foreground"
                          : giorni < 0
                            ? "text-destructive"
                            : giorni <= 60
                              ? "text-amber-400"
                              : "text-muted-foreground"
                      )}
                    >
                      {giorni === null ? "senza scadenza" : dueLabel(giorni)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{formatDate(item.data_scadenza)}</p>
                  </>
                }
                actions={
                  <RowActions
                    onEdit={() => setDialog({ open: true, initial: item })}
                    onDelete={() => remove(item)}
                  />
                }
              />
            );
          })
        )}
      </RecordCard>

      <DocumentoDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        initial={dialog.initial}
        onSaved={reload}
      />
    </div>
  );
}