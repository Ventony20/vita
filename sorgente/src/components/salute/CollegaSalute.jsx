import { useRef, useState } from "react";
import { ClipboardPaste, FileArchive, HeartPulse } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { applicaSalute } from "@/lib/dati";
import { leggiEsportazione } from "@/lib/esportazione";
import { leggiNotifiche } from "@/lib/notifiche";

const COMANDO = "Vita Salute";

/** Come si costruisce a mano in Comandi Rapidi. I nomi inglesi sono quelli dei pulsanti sull'iPhone. */
const PASSI = [
  "In Shortcuts tocca + in basso. In Search scrivi “health” e scegli Find Health Samples.",
  "Come Type scegli Steps. Poi Add Filter: Start Date, is in the last, 7 days.",
  "Apri la freccia dell'azione e metti Group By su Day.",
  "In Search scrivi “text”, scegli Text e scrivi: Vita Salute, a capo Passi, a capo.",
  "Dalla barra sopra la tastiera inserisci Health Samples: toccalo e scegli Start Date. A capo, inseriscilo di nuovo e scegli Value.",
  "In Search scrivi “clipboard” e scegli Copy to Clipboard.",
  `In alto tocca New Shortcut, poi Rename: ${COMANDO}. Avvialo con ▶ e consenti l'accesso.`,
];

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
    const { misure, incomplete } = leggiNotifiche(testo) || {};
    if (incomplete?.length) toast.error(`Non riesco a leggere: ${incomplete.join(", ")}.`, { description: "Nel comando controlla Group By: Day, e che ci siano sia Start Date sia Value.", duration: 12000 });
    if (incomplete?.length && !misure.length) return;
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
            <p>Serve ai pulsanti 1 e 2. Si costruisce una volta sola:</p>
            <ol className="list-decimal space-y-1.5 pl-4">
              {PASSI.map((passo) => <li key={passo}>{passo}</li>)}
            </ol>
            <p>
              Per un'altra misura aggiungi un altro Find Health Samples prima di Text e, nel testo, il suo nome con Start Date e
              Value. Per esempio: Distanza, Calorie attive, Battito a riposo, Peso.
            </p>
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
