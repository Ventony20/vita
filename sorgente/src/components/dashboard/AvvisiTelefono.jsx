import { useState } from "react";
import { Button } from "@/components/ui/button";
import { salvaBackup } from "@/components/layout/BackupPanel";
import { contaVoci, ultimoBackup } from "@/lib/dati";
import { installata } from "@/lib/telefono";
import { daysUntil } from "@/lib/vita";

/** Ricorda di installare l'app prima di usarla, e di fare un backup ogni 30 giorni. */
export default function AvvisiTelefono() {
  const [ultimo, setUltimo] = useState(ultimoBackup);
  const serveBackup = contaVoci() > 0 && (!ultimo || daysUntil(ultimo) < -30);

  return (
    <>
      {!installata() ? (
        <div className="card-soft p-4">
          <p className="text-sm font-semibold">Prima aggiungila alla schermata Home</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Su iPhone: tasto Condividi, poi «Aggiungi alla schermata Home». I dati scritti qui nel browser non passano da
            soli all'app installata.
          </p>
        </div>
      ) : null}
      {serveBackup ? (
        <div className="card-soft flex items-center gap-3 p-4">
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-muted-foreground">
            <span className="block text-sm font-semibold text-foreground">
              {ultimo ? "È ora di un nuovo backup" : "Non hai ancora un backup"}
            </span>
            Se perdi il telefono, è l'unico modo per riavere i dati.
          </p>
          <Button
            size="sm"
            onClick={async () => {
              if (await salvaBackup()) setUltimo(ultimoBackup());
            }}
          >
            Salva
          </Button>
        </div>
      ) : null}
    </>
  );
}
