import { abituali, impegni, proiezioneAnnua, ricorrenti, ritmoDelMese, totale, variazione } from "@/lib/statistiche";
import { formatEuro } from "@/lib/vita";
import StatTile from "@/components/common/StatTile";
import { Linee } from "@/components/statistiche/grafici";
import { Dati, Elenco, RigaBarra, Scheda, Variazione, Vuoto, dataPiena, euro, nomeMese } from "@/components/statistiche/pezzi";

export default function Previsioni({ voci, spese, oggi, apri }) {
  const ritmo = ritmoDelMese(spese, oggi);
  const anno = proiezioneAnnua(spese, oggi);
  const fissi = ricorrenti(spese, oggi);
  const soliti = abituali(spese, oggi);
  const futuri = impegni(voci, oggi);
  const nome = nomeMese(oggi, { month: "long" });

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label={`Fine ${nome}`}
          value={ritmo.previsione ? formatEuro(ritmo.previsione.centro) : "—"}
          hint={ritmo.previsione ? `tra ${formatEuro(ritmo.previsione.da)} e ${formatEuro(ritmo.previsione.a)}` : "servono 3 mesi di spese"}
          tone="brand"
        />
        <StatTile label="Speso finora" value={formatEuro(ritmo.speso)} hint={ritmo.tipicoOggi ? <><Variazione valore={variazione(ritmo.speso, ritmo.tipicoOggi)} /> su un mese tipico</> : `giorno ${ritmo.giorno} di ${ritmo.giorni}`} />
        <StatTile label="Mese medio" value={anno ? formatEuro(anno.media) : "—"} hint={anno ? `ultimi ${anno.mesi} mesi interi` : "servono 3 mesi di spese"} />
        <StatTile label="Di questo passo" value={anno ? formatEuro(anno.anno) : "—"} hint="in un anno" />
      </div>

      <Scheda titolo={`Il ritmo di ${nome}`} sotto={ritmo.mesi ? `Quanto hai speso in tutto, giorno dopo giorno. Il mese tipico viene dagli ultimi ${ritmo.mesi}` : "Quanto hai speso in tutto, giorno dopo giorno"}>
        <Linee
          altezza={220}
          dati={ritmo.serie.map((g) => ({ ...g, label: String(g.giorno) }))}
          serie={[{ chiave: "ora", nome: nomeMese(oggi, { month: "long" }) }, ...(ritmo.mesi ? [{ chiave: "tipico", nome: "Mese tipico", spenta: true }] : [])]}
          titolo={(r) => `${r.giorno} ${nome}`}
        />
      </Scheda>

      <div className="grid gap-4 lg:grid-cols-2">
        <Scheda titolo="Già in calendario" sotto={futuri.length ? `${euro(totale(futuri.map((f) => ({ importo: Number(f.importo) }))))} da pagare da domani in poi` : null}>
          {futuri.length ? (
            <Dati righe={futuri.slice(0, 12).map((f) => ({ nome: f.titolo, sotto: dataPiena(f.data_scadenza), valore: euro(Number(f.importo)) }))} />
          ) : (
            <Vuoto>Nessun pagamento futuro con un importo. Aggiungilo in Scadenze.</Vuoto>
          )}
        </Scheda>

        <Scheda titolo="Pagamenti che tornano" sotto={fissi.length ? `Trovati da soli: circa ${euro(fissi.reduce((t, f) => t + f.anno, 0))} in un anno` : "Trovati da soli, guardando date e importi"}>
          {fissi.length ? (
            <Dati
              righe={fissi.map((f) => ({
                nome: f.nome,
                sotto: `${f.ritmo} · ultimo ${dataPiena(f.ultima)}${f.prossima > oggi ? ` · prossimo verso il ${dataPiena(f.prossima)}` : ""}`,
                valore: euro(f.importo),
                onClick: () => apri({ titolo: f.nome, righe: spese.filter((s) => f.ids.includes(s.id)) }),
              }))}
            />
          ) : (
            <Vuoto>Ancora nessuno: servono almeno tre pagamenti simili a distanza regolare.</Vuoto>
          )}
        </Scheda>
      </div>

      <Scheda titolo="Dove torni sempre" sotto="Presenti in quasi tutti gli ultimi mesi interi, con la media al mese">
        {soliti.length ? (
          <Elenco righe={soliti} primi={8}>
            {(n) => (
              <RigaBarra
                key={n.chiave}
                nome={n.nome}
                valore={`${euro(n.alMese)} al mese`}
                quota={(n.alMese / soliti[0].alMese) * 100}
                sotto={`${n.mesi} mesi su ${n.su} · ${n.quante} volte`}
                onClick={() => { const r = spese.filter((s) => s.chiave === n.chiave); apri({ titolo: n.nome, righe: r, storia: r }); }}
              />
            )}
          </Elenco>
        ) : (
          <Vuoto>Servono almeno tre mesi interi di spese.</Vuoto>
        )}
      </Scheda>
    </>
  );
}
