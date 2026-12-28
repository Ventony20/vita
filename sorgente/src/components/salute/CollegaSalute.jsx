import { useRef, useState } from "react";
import { ClipboardPaste, Copy, FileArchive, HeartPulse } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { applicaSalute } from "@/lib/dati";
import { leggiEsportazione } from "@/lib/esportazione";
import { leggiNotifiche } from "@/lib/notifiche";

const COMANDO = "Vita Salute";

/** Da incollare in Comandi Rapidi, che da iOS 27 costruisce il comando a partire dalla descrizione. */
const DESCRIZIONE = `Create a shortcut named "${COMANDO}". Repeat for each of the last 7 days, today included. For each day find my Health samples of that day, grouped by day so that iPhone and Apple Watch are not counted twice, and write a text block with exactly these lines, in this order. Skip a line if there is no data.
${COMANDO}
the date of that day as yyyy-MM-dd
Passi: total Steps
Distanza: total Walking + Running Distance in km
Piani: total Flights Climbed
Calorie attive: total Active Energy in kcal
Esercizio: total Exercise Minutes
Sonno: total minutes asleep in the night that ended that day, without In Bed and Awake
Battito a riposo: average Resting Heart Rate
Variabilità: average Heart Rate Variability in ms
Ossigeno: average Blood Oxygen
Peso: latest Weight in kg
Put all the blocks one after the other in a single text and copy it to the clipboard. Do not show anything else.`;

export default function CollegaSalute({ vuoto, onSaved }) {
  const fileRef = useRef(null);
  const [avanzamento, setAvanzamento] = useState(null);
  const [aiuto, setAiuto] = useState(vuoto);

  function salva(salute) {
    const cambiati = applicaSalute(salute);
    if (!cambiati) return void toast.info("Era già tutto aggiornato.");
    toast.success("Dati di Salute aggiornati", { description: `${salute.misure.length} giorni letti${salute.allenamenti ? `, ${salute.allenamenti.length} allenamenti` : ""}.` });
    onSaved();
  }

  async function incolla() {
    let testo;
    try {
      testo = await navigator.clipboard.readText();
    } catch {
      return void toast.error("Non ho potuto leggere gli appunti. Riprova e tocca “Paste”.");
    }
    const misure = leggiNotifiche(testo)?.misure;
    if (!misure?.length) return void toast.error("Negli appunti non ci sono dati di Salute.", { description: `Prima esegui il comando “${COMANDO}”.` });
    try {
      salva({ misure });
    } catch {
      // l'avviso è già comparso
    }
  }

  async function importa(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setAvanzamento(0);
    try {
      const salute = await leggiEsportazione(file, setAvanzamento);
      if (salute?.misure.length || salute?.allenamenti.length) salva(salute);
      else toast.error("Questo file non è l'archivio di Salute.", { description: "Serve lo zip creato con “Export All Health Data”.", duration: 10000 });
    } catch {
      toast.error("Non riesco a leggere tutto il file. Riprova tenendo Vita aperta.");
    } finally {
      setAvanzamento(null);
    }
  }

  async function copia() {
    try {
      await navigator.clipboard.writeText(DESCRIZIONE);
      toast.success("Descrizione copiata. Incollala in Shortcuts.");
    } catch {
      toast.error("Non riesco a copiarla.");
    }
  }

  return (
    <section className="card-surface p-5">
      <h2 className="font-display text-base font-bold tracking-tight">App Salute</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">I dati restano solo su questo telefono.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Button asChild>
          <a href={`shortcuts://run-shortcut?name=${encodeURIComponent(COMANDO)}`}>
            <HeartPulse className="mr-2 h-4 w-4" />
            1. Leggi
          </a>
        </Button>
        <Button variant="outline" onClick={incolla}>
          <ClipboardPaste className="mr-2 h-4 w-4" />
          2. Incolla
        </Button>
      </div>
      <button type="button" aria-expanded={aiuto} onClick={() => setAiuto(!aiuto)} className="press mt-3 text-xs font-semibold text-brand">
        {aiuto ? "Nascondi la preparazione" : "Preparazione e archivio completo"}
      </button>
      {aiuto ? (
        <div className="mt-4 space-y-5 border-t border-border/70 pt-4 text-xs leading-relaxed text-muted-foreground">
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-foreground">Tutto lo storico</p>
            <p>
              In Salute tocca la tua foto, poi Export All Health Data e Save to Files. Qui scegli lo zip: entrano anni di dati, il
              sonno e gli allenamenti.
            </p>
            <Button variant="outline" className="w-full" onClick={() => fileRef.current.click()}>
              <FileArchive className="mr-2 h-4 w-4" />
              Scegli l'archivio
            </Button>
            <input ref={fileRef} type="file" accept=".zip,.xml,application/zip,text/xml" className="hidden" onChange={importa} />
          </div>
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-foreground">Comando “{COMANDO}”</p>
            <p>
              Serve ai pulsanti 1 e 2. Copia la descrizione, apri Shortcuts, tocca + e incollala: iPhone costruisce il comando da
              solo. Al primo avvio consenti l'accesso a Salute.
            </p>
            <Button variant="outline" className="w-full" onClick={copia}>
              <Copy className="mr-2 h-4 w-4" />
              Copia la descrizione
            </Button>
          </div>
        </div>
      ) : null}

      <AlertDialog open={avanzamento !== null}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leggo i dati di Salute</AlertDialogTitle>
            <AlertDialogDescription>Tieni Vita aperta: con tanti anni di dati può volerci qualche minuto.</AlertDialogDescription>
          </AlertDialogHeader>
          <div role="progressbar" aria-valuenow={Math.round((avanzamento || 0) * 100)} className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-brand" style={{ width: `${(avanzamento || 0) * 100}%` }} />
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
