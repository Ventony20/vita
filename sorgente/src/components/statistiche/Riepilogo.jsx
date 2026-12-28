import { annoSuAnno, classifica, fuoriDalConto, mediana, nelTratto, perGiornoSettimana, perMese, riassunto, totale, variazione } from "@/lib/statistiche";
import { formatEuro } from "@/lib/vita";
import StatTile from "@/components/common/StatTile";
import { Colonne } from "@/components/statistiche/grafici";
import { Dati, Scheda, Variazione, dataPiena, euro, nomeMese, numero, quante } from "@/components/statistiche/pezzi";

/** Le due o tre cose che saltano all'occhio, scritte a parole. */
function inEvidenza({ righe, prima, numeri, tratto }) {
  const frasi = [];
  const categorie = classifica(righe, prima, "categoria").filter((c) => c.nome !== "Altro");
  if (prima.length) {
    const delta = categorie.map((c) => ({ ...c, diff: c.totale - c.prima })).sort((a, b) => b.diff - a.diff);
    const su = delta[0];
    if (su?.diff > 0) frasi.push(`${su.nome}: ${euro(su.diff)} in più rispetto al periodo prima.`);
    const spente = classifica(prima, righe, "categoria").filter((c) => c.nome !== "Altro").map((c) => ({ ...c, diff: c.totale - c.prima })).sort((a, b) => b.diff - a.diff)[0];
    if (spente?.diff > 0) frasi.push(`${spente.nome}: ${euro(spente.diff)} in meno.`);
  } else if (categorie[0]) {
    frasi.push(`${categorie[0].nome} è la voce più pesante: ${numero(categorie[0].quota)}% di tutto.`);
  }
  const ordinate = [...righe].sort((a, b) => b.importo - a.importo);
  if (righe.length >= 20) frasi.push(`I 5 pagamenti più grandi fanno da soli il ${numero((totale(ordinate.slice(0, 5)) / numeri.speso) * 100)}% della spesa.`);
  const piccoli = righe.filter((r) => r.importo <= 5);
  if (piccoli.length >= 5) frasi.push(`${numero(piccoli.length)} spese fino a 5 € fanno insieme ${euro(totale(piccoli))}.`);
  if (numeri.giorni >= 28) {
    const g = perGiornoSettimana(righe, tratto);
    const fine = (g[5].totale + g[6].totale) / (g[5].volte + g[6].volte);
    const feriali = g.slice(0, 5).reduce((t, x) => t + x.totale, 0) / g.slice(0, 5).reduce((t, x) => t + x.volte, 0);
    frasi.push(`Nel fine settimana spendi ${euro(fine)} al giorno, dal lunedì al venerdì ${euro(feriali)}.`);
  }
  return frasi;
}

export default function Riepilogo({ voci, spese, righe, prima, tratto, oggi, apri }) {
  const numeri = riassunto(righe, tratto);
  const vecchi = tratto.confronto ? riassunto(prima, tratto.confronto) : null;
  const { cauzioni, attesa } = fuoriDalConto(voci, oggi);
  const mesi = perMese(righe, tratto);
  // il primo e l'ultimo mese possono essere a metà: nei record entrano solo quelli interi
  const interi = mesi.filter((m) => `${m.mese}-01` >= tratto.da && m.mese < oggi.slice(0, 7));
  const record = [...interi].sort((a, b) => b.totale - a.totale);
  const anni = annoSuAnno(spese, oggi);
  const frasi = inEvidenza({ righe, prima, numeri, tratto });
  const top = [...righe].sort((a, b) => b.importo - a.importo)[0];
  const delGiorno = (data) => ({ titolo: dataPiena(data), righe: spese.filter((s) => s.data === data) });
  const delMese = (mese) => ({ titolo: nomeMese(mese), righe: spese.filter((s) => s.data.startsWith(mese)), negozi: true });

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Speso" value={formatEuro(numeri.speso)} hint={vecchi ? <><Variazione valore={variazione(numeri.speso, vecchi.speso)} /> sul periodo prima</> : quante(numeri.giorni, "giorno", "giorni")} />
        <StatTile label="Al giorno" value={euro(numeri.alGiorno)} hint={`circa ${euro(numeri.alMese)} al mese`} />
        <StatTile label="Pagamenti" value={numero(numeri.quante)} hint={vecchi ? <><Variazione valore={variazione(numeri.quante, vecchi.quante)} /> · {numero(numeri.quante / numeri.giorni, 1)} al giorno</> : `${numero(numeri.quante / numeri.giorni, 1)} al giorno`} />
        <StatTile label="Pagamento medio" value={euro(numeri.medio)} hint={`la metà è sotto ${euro(numeri.mediano)}`} />
      </div>

      {frasi.length ? (
        <Scheda titolo="In evidenza">
          <ul className="space-y-2.5 text-sm text-foreground/90">
            {frasi.map((f) => (
              <li key={f} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                {f}
              </li>
            ))}
          </ul>
        </Scheda>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Scheda
          titolo={`${anni.anno} e ${anni.anno - 1}`}
          sotto="Mese contro mese, qualunque periodo tu scelga"
          destra={anni.completo ? <Variazione valore={variazione(anni.ora, anni.prima)} className="text-sm" /> : null}
        >
          <Colonne
            dati={anni.mesi.map((m) => ({ ...m, label: nomeMese(m.mese, { month: "narrow" }) }))}
            serie={[{ chiave: "ora", nome: String(anni.anno) }, { chiave: "prima", nome: String(anni.anno - 1), spenta: true }]}
            titolo={(r) => nomeMese(r.mese, { month: "long" })}
          />
          {anni.completo ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Fino a oggi {formatEuro(anni.ora)}, l'anno scorso alla stessa data {formatEuro(anni.prima)}.
            </p>
          ) : null}
        </Scheda>

        <Scheda titolo="Record del periodo" sotto="Tocca una riga per vedere le spese">
          <Dati
            righe={[
              top && { nome: "Pagamento più alto", sotto: top.titolo, valore: euro(top.importo), onClick: () => apri(delGiorno(top.data)) },
              numeri.giornoTop && { nome: "Giorno più caro", sotto: dataPiena(numeri.giornoTop.data), valore: euro(numeri.giornoTop.totale), onClick: () => apri(delGiorno(numeri.giornoTop.data)) },
              record.length > 1 && { nome: "Mese più caro", sotto: nomeMese(record[0].mese), valore: euro(record[0].totale), onClick: () => apri(delMese(record[0].mese)) },
              record.length > 1 && { nome: "Mese più leggero", sotto: nomeMese(record.at(-1).mese), valore: euro(record.at(-1).totale), onClick: () => apri(delMese(record.at(-1).mese)) },
              record.length > 2 && { nome: "Mese tipico", sotto: "metà dei mesi costa meno, metà di più", valore: euro(mediana(interi.map((m) => m.totale))) },
              { nome: "Giorni senza spese", sotto: `su ${numero(numeri.giorni)}`, valore: numeri.giorniSenza },
              numeri.serieSenza.giorni > 1 && { nome: "Più giorni di fila senza spese", sotto: `dal ${dataPiena(numeri.serieSenza.da)}`, valore: numeri.serieSenza.giorni },
            ]}
          />
        </Scheda>
      </div>

      <Scheda titolo="Tutti i mesi" sotto="Il mese in corso è ancora aperto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="pb-2 font-medium">Mese</th>
              <th className="pb-2 text-right font-medium">Pagamenti</th>
              <th className="pb-2 text-right font-medium">Medio</th>
              <th className="pb-2 text-right font-medium">Speso</th>
            </tr>
          </thead>
          <tbody>
            {[...mesi].reverse().map((m) => (
              <tr key={m.mese} className="border-t border-border">
                <td>
                  <button type="button" className="press w-full py-2.5 text-left font-medium first-letter:uppercase" onClick={() => apri(delMese(m.mese))}>
                    {nomeMese(m.mese, { month: "short", year: "numeric" })}
                  </button>
                </td>
                <td className="tabular text-right text-muted-foreground">{m.quante}</td>
                <td className="tabular text-right text-muted-foreground">{euro(m.medio)}</td>
                <td className="tabular text-right font-semibold">{formatEuro(m.totale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scheda>

      {cauzioni.length || attesa.length ? (
        <Scheda titolo="Fuori dal conto" sotto="In queste statistiche entra solo quello che hai già pagato. Il resto è qui, da sempre a oggi">
          <Dati
            righe={[
              attesa.length > 0 && { nome: "In attesa di pagamento", sotto: quante(attesa.length, "voce", "voci"), valore: euro(totale(attesa)), onClick: () => apri({ titolo: "In attesa di pagamento", righe: attesa, daPagare: true }) },
              cauzioni.length > 0 && { nome: "Cauzioni versate", sotto: "soldi che possono tornare", valore: euro(totale(cauzioni)), onClick: () => apri({ titolo: "Cauzioni versate", righe: cauzioni }) },
            ]}
          />
        </Scheda>
      ) : null}
    </>
  );
}
