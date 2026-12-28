import { useState } from "react";
import { toast } from "sonner";
import { dati } from "@/lib/dati";
import { daysUntil, formatEuro, sum, todayISO } from "@/lib/vita";
import { Button } from "@/components/ui/button";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import StatTile from "@/components/common/StatTile";
import ScadenzaRow from "@/components/scadenze/ScadenzaRow";
import ScadenzaDialog from "@/components/scadenze/ScadenzaDialog";

const GRUPPI = [
  { titolo: "In ritardo", contiene: (giorni) => giorni < 0 },
  { titolo: "Entro 30 giorni", contiene: (giorni) => giorni >= 0 && giorni <= 30 },
  { titolo: "Più avanti", contiene: (giorni) => giorni > 30 },
];

/** Riquadro con quello che c'è da pagare adesso; toccandolo si apre l'elenco, con i rinnovi lontani a parte. */
export default function DaPagare({ items, onChange, label = "Da pagare", tone }) {
  const [aperto, setAperto] = useState(false);
  // quelle segnate qui restano in elenco finché non si chiude, così un tocco sbagliato si annulla
  const [segnate, setSegnate] = useState([]);
  const [modifica, setModifica] = useState({ open: false, initial: null });

  const daPagare = (item) => item.stato !== "Pagato";
  const aperte = items.filter((item) => daPagare(item) || segnate.includes(item.id));
  const gruppi = GRUPPI.map((gruppo) => ({
    ...gruppo,
    voci: aperte.filter((item) => gruppo.contiene(daysUntil(item.data_scadenza))),
  }));
  const [ritardo, vicine, lontane] = gruppi.map((gruppo) => gruppo.voci.filter(daPagare));
  const adesso = [...ritardo, ...vicine];

  async function segna(item) {
    const paga = daPagare(item);
    setSegnate((prima) => [...prima, item.id]);
    await dati.Scadenza.update(item.id, { stato: paga ? "Pagato" : "Da pagare", data_pagamento: paga ? todayISO() : "" });
    await onChange();
  }

  async function elimina(item) {
    await dati.Scadenza.delete(item.id);
    toast.success("Scadenza eliminata");
    await onChange();
  }

  return (
    <>
      <StatTile
        label={label}
        value={formatEuro(sum(adesso))}
        tone={tone}
        hint={lontane.length ? `entro 30 giorni · più avanti ${formatEuro(sum(lontane))}` : "entro 30 giorni"}
        onClick={() => {
          setSegnate([]);
          setAperto(true);
        }}
      />
      <ResponsiveDialog
        open={aperto}
        onOpenChange={setAperto}
        title="Ancora da pagare"
        footer={
          <Button variant="outline" onClick={() => setAperto(false)}>
            Chiudi
          </Button>
        }
      >
        {aperte.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Non hai niente da pagare.</p>
        ) : (
          <div className="space-y-5">
            {gruppi
              .filter((gruppo) => gruppo.voci.length)
              .map((gruppo) => (
                <section key={gruppo.titolo}>
                  <div className="flex items-baseline justify-between px-1 pb-2">
                    <h3 className="label-caps">{gruppo.titolo}</h3>
                    <span className="tabular text-xs font-semibold text-foreground">{formatEuro(sum(gruppo.voci.filter(daPagare)), 2)}</span>
                  </div>
                  <div className="overflow-hidden rounded-2xl border border-border">
                    {gruppo.voci.map((item) => (
                      <ScadenzaRow
                        key={item.id}
                        item={item}
                        esteso
                        onToggle={segna}
                        onEdit={() => {
                          setAperto(false);
                          setModifica({ open: true, initial: item });
                        }}
                        onDelete={() => elimina(item)}
                      />
                    ))}
                  </div>
                </section>
              ))}
          </div>
        )}
      </ResponsiveDialog>
      <ScadenzaDialog
        open={modifica.open}
        onOpenChange={(open) => setModifica((prev) => ({ ...prev, open }))}
        initial={modifica.initial}
        onSaved={onChange}
      />
    </>
  );
}
