import { useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Sparkles, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cercaAggiornamento } from "@/lib/aggiorna";
import { aggiungiArrivi, aggiungiInvestimenti, aggiungiMisure, contaVoci, correggiArrivi, creaBackup, eFilePerVita, leggiArrivi, leggiBackup, leggiNome, ripristinaBackup, scriviNome, segnaBackup, ultimoBackup } from "@/lib/dati";
import { leggiNotifiche } from "@/lib/notifiche";
import { consegnaFile } from "@/lib/telefono";
import { formatDate, formatEuro, todayISO } from "@/lib/vita";

export async function salvaBackup() {
  const oggi = todayISO();
  if (!(await consegnaFile(creaBackup(oggi), `vita-backup-${oggi}.json`, "application/json"))) return false;
  segnaBackup(oggi);
  toast.success("Backup creato. Controlla di averlo salvato.");
  return true;
}

export default function BackupPanel() {
  const fileRef = useRef(null);
  const arriviRef = useRef(null);
  const [nome, setNome] = useState(leggiNome);
  const [ultimo, setUltimo] = useState(ultimoBackup);
  const [daRipristinare, setDaRipristinare] = useState(null);
  const [esito, setEsito] = useState(null);

  async function scegliFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const backup = leggiBackup(await file.text());
    if (backup) setDaRipristinare(backup);
    else toast.error("Questo file non è un backup di Vita.");
  }

  async function scegliArrivi(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const testo = await file.text();
    const notifiche = leggiNotifiche(testo);
    const arrivi = notifiche || leggiArrivi(testo);
    if (!arrivi && eFilePerVita(testo)) {
      toast.error("Vita non riconosce qualcosa in questo file. Cerco un aggiornamento dell'app: se si ricarica, riprova.");
      return void cercaAggiornamento().catch(() => {});
    }
    if (!arrivi) {
      const inizio = testo.trim().slice(0, 40) || "niente, è vuoto";
      const letto = `Ho letto “${file.name}”, ${Math.ceil(file.size / 1024)} KB, che inizia con: ${inizio}`;
      return void toast.error("Questo file non contiene dati per Vita.", { description: letto, duration: 15000 });
    }
    let risultato;
    try {
      const giorni = aggiungiMisure(arrivi.misure || []) + aggiungiInvestimenti(arrivi) + correggiArrivi(arrivi);
      risultato = { ...aggiungiArrivi(arrivi), giorni };
    } catch {
      return; // l'avviso è già comparso
    }
    if (risultato.doppioni.length || risultato.escluse.length) setEsito(risultato);
    else if (risultato.nuove || risultato.unite || risultato.giorni) window.location.reload();
    else toast.info("Era già tutto aggiornato.");
  }

  function chiudiEsito() {
    if (esito.nuove || esito.unite || esito.giorni) window.location.reload();
    else setEsito(null);
  }

  function ripristina() {
    try {
      ripristinaBackup(daRipristinare);
    } catch {
      return; // l'avviso è già comparso e i dati di prima sono intatti
    }
    window.location.reload();
  }

  return (
    <div className="mt-6 space-y-5 border-t border-border/70 px-1 pt-5">
      <label className="block space-y-1.5 text-xs font-medium text-muted-foreground">
        Il tuo nome
        <Input value={nome} onChange={(e) => setNome(e.target.value)} onBlur={() => scriviNome(nome)} placeholder="Per il saluto" />
      </label>
      <div className="space-y-2.5">
        <p className="text-sm font-semibold text-foreground">Spese e Salute</p>
        <p className="text-xs text-muted-foreground">Versione dell'app: {__VERSIONE__}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Apri qui il file di Comandi Rapidi, con pagamenti e dati di Salute, oppure quello che Claude ti dà quando gli scrivi
          “aggiorna”. I doppioni vengono saltati.
        </p>
        <Button variant="outline" className="w-full" onClick={() => arriviRef.current.click()}>
          <Sparkles className="mr-2 h-4 w-4" />
          Aggiungi dal file
        </Button>
        <input ref={arriviRef} type="file" accept=".json,.txt,application/json,text/plain" className="hidden" onChange={scegliArrivi} />
      </div>
      <div className="space-y-2.5">
        <p className="text-sm font-semibold text-foreground">Backup</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          I dati sono solo su questo dispositivo.{" "}
          {ultimo ? `Ultimo backup: ${formatDate(ultimo, { year: "numeric" })}.` : "Non hai ancora fatto un backup."} Il file
          contiene tutto in chiaro: tienilo in un posto privato.
        </p>
        <Button
          className="w-full"
          onClick={async () => {
            if (await salvaBackup()) setUltimo(ultimoBackup());
          }}
        >
          <Download className="mr-2 h-4 w-4" />
          Salva backup
        </Button>
        <Button variant="outline" className="w-full" onClick={() => fileRef.current.click()}>
          <Upload className="mr-2 h-4 w-4" />
          Ripristina
        </Button>
        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={scegliFile} />
      </div>

      <AlertDialog open={!!daRipristinare} onOpenChange={(open) => !open && setDaRipristinare(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ripristinare il backup?</AlertDialogTitle>
            <AlertDialogDescription>
              Il file{daRipristinare?.creato ? ` del ${formatDate(daRipristinare.creato, { year: "numeric" })}` : ""} contiene{" "}
              {daRipristinare?.voci} voci. Sostituiscono le {contaVoci()} che hai ora.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annulla</AlertDialogCancel>
            <AlertDialogAction onClick={ripristina}>Ripristina</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!esito} onOpenChange={(open) => !open && chiudiEsito()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{esito?.nuove === 1 ? "1 voce aggiunta" : `${esito?.nuove || "Nessuna"} ${esito?.nuove ? "voci aggiunte" : "voce aggiunta"}`}</AlertDialogTitle>
            <AlertDialogDescription>Queste non le ho aggiunte. Se una è una spesa vera, inseriscila a mano.</AlertDialogDescription>
          </AlertDialogHeader>
          <ul className="max-h-60 space-y-2 overflow-y-auto text-sm">
            {esito?.doppioni.map((v) => (
              <li key={v.origine}>
                <span className="font-medium">Già presente:</span> {v.titolo}, {formatEuro(v.importo, 2)}
              </li>
            ))}
            {esito?.escluse.map((f) => (
              <li key={f.origine} className="break-words">
                <span className="font-medium">Non sembra una spesa:</span> {f.testo}
              </li>
            ))}
          </ul>
          <AlertDialogFooter>
            <AlertDialogAction onClick={chiudiEsito}>Ho capito</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
