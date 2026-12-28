import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { areaMeta } from "@/lib/vita";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import RowActions from "@/components/common/RowActions";
import { Button } from "@/components/ui/button";
import { Contact, Mail, Phone, Plus } from "lucide-react";
import ContattoDialog from "@/components/rubrica/ContattoDialog";

export const Route = createFileRoute("/_app/rubrica")({
  component: RubricaPage,
});

function RubricaPage() {
  const { items, loading, reload } = useCollection("Contatto", {}, { sort: "nome" });
  const [dialog, setDialog] = useState({ open: false, initial: null });

  async function remove(item) {
    await dati.Contatto.delete(item.id);
    toast.success("Contatto eliminato");
    await reload();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Chi chiamare"
        title="Rubrica"
        description="Idraulico, meccanico, medico e tutti i numeri che servono."
      >
        <Button onClick={() => setDialog({ open: true, initial: null })}>
          <Plus className="mr-2 h-4 w-4" />
          Nuovo contatto
        </Button>
      </PageHeader>

      {loading ? (
        <div className="card-surface px-5 py-10 text-center text-sm text-muted-foreground">Caricamento…</div>
      ) : items.length === 0 ? (
        <div className="card-surface">
          <EmptyState
            icon={Contact}
            title="Nessun contatto"
            description="Salva i numeri utili: li ritrovi qui quando serve."
            action={
              <Button size="sm" onClick={() => setDialog({ open: true, initial: null })}>
                Aggiungi contatto
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const area = areaMeta(item.area);
            return (
              <div key={item.id} className="card-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${area.soft} ${area.text}`}>
                      {item.nome?.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{item.nome}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[item.categoria, item.area].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                  <RowActions
                    onEdit={() => setDialog({ open: true, initial: item })}
                    onDelete={() => remove(item)}
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {item.telefono ? (
                    <a
                      href={`tel:${item.telefono}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:border-brand/50"
                    >
                      <Phone className="h-3.5 w-3.5 text-brand" />
                      {item.telefono}
                    </a>
                  ) : null}
                  {item.email ? (
                    <a
                      href={`mailto:${item.email}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:border-brand/50"
                    >
                      <Mail className="h-3.5 w-3.5 text-brand" />
                      {item.email}
                    </a>
                  ) : null}
                </div>

                {item.note ? <p className="mt-2 text-xs text-muted-foreground">{item.note}</p> : null}
              </div>
            );
          })}
        </div>
      )}

      <ContattoDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        initial={dialog.initial}
        onSaved={reload}
      />
    </div>
  );
}