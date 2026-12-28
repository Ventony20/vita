import { useState } from "react";
import { classifica, negoziNuovi, perFascia, perGruppo, totale, variazione } from "@/lib/statistiche";
import { Input } from "@/components/ui/input";
import { Dati, Elenco, RigaBarra, Scelte, Scheda, Vuoto, dataPiena, euro, numero, quante } from "@/components/statistiche/pezzi";

export default function Dove({ spese, righe, prima, tratto, apri }) {
  const [ordine, setOrdine] = useState("totale");
  const [cerca, setCerca] = useState("");

  const conPrima = Boolean(tratto.confronto);
  const delta = (v) => (conPrima ? variazione(v.totale, v.prima) : undefined);
  const speso = totale(righe);
  const gruppi = perGruppo(righe, prima);
  const categorie = classifica(righe, prima, "categoria");
  const negozi = classifica(righe, prima, "chiave");
  const nuovi = negoziNuovi(spese, righe, tratto.da);
  const fasce = perFascia(righe);
  const maxFascia = Math.max(...fasce.map((f) => f.quante), 1);
  const grandi = [...righe].sort((a, b) => b.importo - a.importo).slice(0, 10);

  const testo = cerca.trim().toLowerCase();
  const visti = negozi.filter((n) => n.nome.toLowerCase().includes(testo)).sort((a, b) => b[ordine] - a[ordine]);
  const maxNegozio = visti[0]?.[ordine] || 1;

  const apriCategoria = (c) =>
    apri({ titolo: c.nome, righe: righe.filter((r) => r.categoria === c.chiave), storia: spese.filter((r) => r.categoria === c.chiave), negozi: true });
  const apriNegozio = (n) =>
    apri({ titolo: n.nome, righe: righe.filter((r) => r.chiave === n.chiave), storia: spese.filter((r) => r.chiave === n.chiave) });

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Scheda titolo="Che tipo di spese" sotto="Le categorie riunite in gruppi">
          <div className="space-y-4">
            {gruppi.map((g) => (
              <RigaBarra key={g.chiave} nome={g.nome} valore={euro(g.totale)} quota={g.quota} sotto={`${numero(g.quota)}% · ${quante(g.quante, "pagamento", "pagamenti")}`} variazione={delta(g)} />
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Necessarie: casa, bollette, spesa, trasporti, salute, studio. Per piacere: bar, svago, viaggi, acquisti, abbonamenti.
          </p>
        </Scheda>

        <Scheda titolo="Categorie" sotto={conPrima ? "Il colore dice se spendi più o meno del periodo prima" : "Tocca per vedere il dettaglio"}>
          <Elenco righe={categorie} primi={7}>
            {(c) => (
              <RigaBarra
                key={c.chiave}
                nome={c.nome}
                valore={euro(c.totale)}
                quota={(c.totale / categorie[0].totale) * 100}
                sotto={`${numero(c.quota)}% · ${quante(c.quante, "pagamento", "pagamenti")} · media ${euro(c.medio)}`}
                variazione={delta(c)}
                onClick={() => apriCategoria(c)}
              />
            )}
          </Elenco>
        </Scheda>
      </div>

      <Scheda titolo="Negozi e persone" sotto={`${numero(negozi.length)} diversi in questo periodo`}>
        <div className="mb-4 flex flex-wrap gap-2">
          <Scelte
            etichetta="Ordina i negozi"
            opzioni={[{ id: "totale", nome: "Per spesa" }, { id: "quante", nome: "Per visite" }, { id: "medio", nome: "Per media" }]}
            valore={ordine}
            onChange={setOrdine}
          />
          <Input value={cerca} onChange={(e) => setCerca(e.target.value)} placeholder="Cerca un negozio" aria-label="Cerca un negozio" className="min-w-[180px] flex-1" />
        </div>
        {visti.length ? (
          <Elenco key={ordine + testo} righe={visti} primi={10}>
            {(n) => (
              <RigaBarra
                key={n.chiave}
                nome={n.nome}
                valore={ordine === "quante" ? quante(n.quante, "volta", "volte") : euro(n[ordine])}
                quota={(n[ordine] / maxNegozio) * 100}
                sotto={ordine === "quante" ? `${euro(n.totale)} · media ${euro(n.medio)}` : `${quante(n.quante, "volta", "volte")} · ${ordine === "medio" ? `in tutto ${euro(n.totale)}` : `media ${euro(n.medio)}`}`}
                variazione={ordine === "totale" ? delta(n) : undefined}
                onClick={() => apriNegozio(n)}
              />
            )}
          </Elenco>
        ) : (
          <Vuoto>Nessun negozio con questo nome.</Vuoto>
        )}
      </Scheda>

      <div className="grid gap-4 lg:grid-cols-2">
        <Scheda titolo="Piccole e grandi spese" sotto="La barra dice quanti pagamenti, a destra quanto pesano">
          <div className="space-y-4">
            {fasce.map((f) => (
              <RigaBarra key={f.nome} nome={f.nome} valore={euro(f.totale)} quota={(f.quante / maxFascia) * 100} sotto={`${quante(f.quante, "pagamento", "pagamenti")} · ${numero(f.quota)}% della spesa`} />
            ))}
          </div>
        </Scheda>

        <Scheda titolo="I 10 pagamenti più grandi" sotto={speso ? `Insieme fanno il ${numero((totale(grandi) / speso) * 100)}% della spesa` : null}>
          <div className="space-y-3">
            {grandi.map((r) => (
              <div key={r.id} className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.titolo}</span>
                  <span className="text-[11px] text-muted-foreground">{dataPiena(r.data)} · {r.categoria}</span>
                </span>
                <span className="tabular shrink-0 font-semibold">{euro(r.importo)}</span>
              </div>
            ))}
          </div>
        </Scheda>
      </div>

      {spese[0]?.data < tratto.da ? (
        <Scheda titolo="Mai visti prima" sotto="Posti e persone comparsi per la prima volta in questo periodo">
          {nuovi.length ? (
            <>
              <Dati
                righe={[
                  { nome: "Nuovi", valore: `${numero(nuovi.length)} su ${numero(negozi.length)}` },
                  { nome: "Spesi lì", valore: euro(totale(nuovi.map((n) => ({ importo: n.totale })))) },
                ]}
              />
              <div className="mt-5">
                <Elenco righe={nuovi} primi={5}>
                  {(n) => <RigaBarra key={n.chiave} nome={n.nome} valore={euro(n.totale)} quota={(n.totale / nuovi[0].totale) * 100} sotto={quante(n.quante, "volta", "volte")} onClick={() => apriNegozio(n)} />}
                </Elenco>
              </div>
            </>
          ) : (
            <Vuoto>Nessun posto nuovo.</Vuoto>
          )}
        </Scheda>
      ) : null}
    </>
  );
}
