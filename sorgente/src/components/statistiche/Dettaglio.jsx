import { classifica, perMese, totale } from "@/lib/statistiche";
import { formatEuro } from "@/lib/vita";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { Button } from "@/components/ui/button";
import { Colonne } from "@/components/statistiche/grafici";
import { Dati, Elenco, RigaBarra, dataPiena, euro, nomeMese, quante } from "@/components/statistiche/pezzi";

/**
 * Tutto su una categoria, un negozio, un giorno o un mese.
 * scelta = { titolo, righe: le spese del periodo, storia?: le spese di sempre, negozi?: mostra dove, daPagare?: voci non ancora pagate }
 */
export default function Dettaglio({ scelta, chiudi, oggi }) {
  const { titolo = "", righe = [], storia, negozi, daPagare } = scelta || {};
  const speso = totale(righe);
  const date = righe.map((r) => r.data);
  const mesi = storia?.length ? perMese(storia, { da: storia[0].data, a: oggi }).slice(-12) : [];
  const dove = negozi ? classifica(righe, [], "chiave").slice(0, 8) : [];

  return (
    <ResponsiveDialog
      open={Boolean(scelta)}
      onOpenChange={(aperta) => !aperta && chiudi()}
      title={titolo}
      footer={<Button variant="outline" className="w-full sm:w-auto" onClick={chiudi}>Chiudi</Button>}
    >
      <div key={titolo} className="space-y-6">
        <Dati
          righe={[
            { nome: daPagare ? "Da pagare" : "Speso", valore: formatEuro(speso, 2) },
            { nome: daPagare ? "Voci" : "Pagamenti", valore: righe.length },
            righe.length > 1 && { nome: "In media a pagamento", valore: formatEuro(speso / righe.length, 2) },
            righe.length > 1 && { nome: "Dal più piccolo al più grande", valore: `${euro(Math.min(...righe.map((r) => r.importo)))} – ${euro(Math.max(...righe.map((r) => r.importo)))}` },
            storia && righe.length > 1 && { nome: "Prima e ultima volta", valore: `${dataPiena(date[0])} – ${dataPiena(date[date.length - 1])}` },
            storia && storia.length > righe.length && { nome: "Da sempre", valore: `${euro(totale(storia))} · ${quante(storia.length, "pagamento", "pagamenti")}` },
          ]}
        />

        {mesi.length > 1 ? (
          <div>
            <h3 className="mb-3 text-sm font-semibold">Mese per mese</h3>
            <Colonne
              altezza={150}
              dati={mesi.map((m) => ({ label: nomeMese(m.mese, { month: "short" }).replace(".", ""), mese: m.mese, valore: m.totale }))}
              titolo={(r) => nomeMese(r.mese)}
            />
          </div>
        ) : null}

        {dove.length > 1 ? (
          <div>
            <h3 className="mb-3 text-sm font-semibold">Dove</h3>
            <div className="space-y-4">
              {dove.map((n) => (
                <RigaBarra key={n.chiave} nome={n.nome} valore={euro(n.totale)} quota={(n.totale / dove[0].totale) * 100} sotto={quante(n.quante, "volta", "volte")} />
              ))}
            </div>
          </div>
        ) : null}

        <div>
          <h3 className="mb-3 text-sm font-semibold">{daPagare ? "Voci" : "Pagamenti"}</h3>
          <Elenco righe={[...righe].reverse()} primi={10} passo={30}>
            {(r) => (
              <div key={r.id} className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.titolo}</span>
                  <span className="text-[11px] text-muted-foreground">{dataPiena(r.data)} · {r.categoria}</span>
                </span>
                <span className="tabular shrink-0 font-semibold">{formatEuro(r.importo, 2)}</span>
              </div>
            )}
          </Elenco>
        </div>
      </div>
    </ResponsiveDialog>
  );
}
