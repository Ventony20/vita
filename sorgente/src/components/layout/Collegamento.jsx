import { useState } from "react";
import { Copy, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { creaChiave } from "@/lib/cifra";
import { leggiCollegamento, scriviCollegamento } from "@/lib/dati";
import { formatDate } from "@/lib/vita";

/** Collega il telefono agli aggiornamenti automatici: la chiave nasce qui, fuori va solo il codice pubblico. */
export default function Collegamento() {
  const [collegamento, setCollegamento] = useState(leggiCollegamento);

  async function collega() {
    const nuovo = { ...(await creaChiave()), letti: [], ultimo: "" };
    scriviCollegamento(nuovo);
    setCollegamento(nuovo);
  }

  async function copia() {
    try {
      await navigator.clipboard.writeText(collegamento.codice);
      toast.success("Codice copiato. Incollalo nella chat con Claude.");
    } catch {
      toast.error("Non riesco a copiarlo: tieni premuto sul codice e copialo a mano.");
    }
  }

  return (
    <div className="space-y-2.5">
      <p className="text-sm font-semibold text-foreground">Aggiornamenti automatici</p>
      {collegamento ? (
        <>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {collegamento.ultimo
              ? `Ultimo aggiornamento ricevuto: ${formatDate(collegamento.ultimo, { year: "numeric" })}.`
              : "Manda questo codice a Claude nella chat. Non è segreto: serve a chiudere i dati, e solo questo telefono li apre."}
          </p>
          <p className="select-all break-all rounded-xl border border-border bg-secondary/40 p-3 font-mono text-[11px] text-foreground">
            {collegamento.codice}
          </p>
          <Button variant="outline" className="w-full" onClick={copia}>
            <Copy className="mr-2 h-4 w-4" />
            Copia il codice
          </Button>
        </>
      ) : (
        <>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Vita riceve da sola le novità preparate da Claude, senza file da importare. I dati viaggiano cifrati.
          </p>
          <Button variant="outline" className="w-full" onClick={collega}>
            <Link2 className="mr-2 h-4 w-4" />
            Collega questo telefono
          </Button>
        </>
      )}
    </div>
  );
}
