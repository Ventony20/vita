import { HeartPulse } from "lucide-react";
import { useCollection } from "@/hooks/use-collection";
import { nelTratto, totale } from "@/lib/statistiche";
import { formatDate, formatEuro } from "@/lib/vita";
import EmptyState from "@/components/common/EmptyState";
import StatTile from "@/components/common/StatTile";
import { Colonne, Linee } from "@/components/statistiche/grafici";
import { Dati, Scheda, dataPiena, euro, numero, quante } from "@/components/statistiche/pezzi";

const segno = (v, testo) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${testo(Math.abs(v))}`;

/** Una misura della salute nel tempo: ultimo valore, minimo, massimo e quanto è cambiata. */
function Misura({ titolo, righe, campo, unita, decimali = 0 }) {
  if (!righe.length) return null;
  const valori = righe.map((r) => r[campo]);
  const testo = (v) => `${numero(v, decimali)} ${unita}`;
  const margine = (Math.max(...valori) - Math.min(...valori)) * 0.2 || 1;
  return (
    <Scheda titolo={titolo} sotto={`${quante(righe.length, "misura", "misure")} nel periodo`}>
      {righe.length > 1 ? (
        <Linee
          altezza={170}
          punti={righe.length <= 40}
          dati={righe.map((r) => ({ label: formatDate(r.data), data: r.data, valore: r[campo] }))}
          formato={testo}
          titolo={(r) => dataPiena(r.data)}
          dominio={[Math.floor(Math.min(...valori) - margine), Math.ceil(Math.max(...valori) + margine)]}
          formatoAsse={(v) => numero(v, 1)}
        />
      ) : null}
      <div className={righe.length > 1 ? "mt-4" : ""}>
        <Dati
          righe={[
            { nome: "Ultima", sotto: dataPiena(righe.at(-1).data), valore: testo(valori.at(-1)) },
            { nome: "Media", valore: testo(valori.reduce((t, v) => t + v, 0) / valori.length) },
            righe.length > 1 && { nome: "Minima e massima", valore: `${numero(Math.min(...valori), decimali)} – ${testo(Math.max(...valori))}` },
            righe.length > 1 && { nome: "Dalla prima misura", valore: segno(valori.at(-1) - valori[0], testo) },
          ]}
        />
      </div>
    </Scheda>
  );
}

export default function Vita({ righe, tratto, oggi }) {
  const misure = nelTratto(useCollection("Misura", {}, { sort: "data" }).items, tratto);
  const saldi = useCollection("Saldo", {}, { sort: "data" }).items;
  const visite = useCollection("Visita", {}, { sort: "data" }).items;
  const interventi = useCollection("Manutenzione", {}, { sort: "data" }).items;
  const veicoli = useCollection("Veicolo").items;
  const documenti = useCollection("Documento").items;

  const passi = misure.filter((m) => m.passi);
  const sommaPassi = passi.reduce((t, m) => t + m.passi, 0);
  const migliore = passi.reduce((m, x) => (x.passi > (m?.passi || 0) ? x : m), null);
  const fatte = nelTratto(visite.filter((v) => v.data), tratto);
  const lavori = nelTratto(interventi.filter((i) => i.data), tratto);
  const costoLavori = totale(lavori.map((l) => ({ importo: Number(l.costo) || 0 })));
  const spesaDi = (area) => totale(righe.filter((r) => r.area === area));
  const scaduti = documenti.filter((d) => d.data_scadenza && d.data_scadenza < oggi).length;
  const primo = saldi[0];
  const ultimo = saldi.at(-1);
  const somma = (s) => s.investimenti + s.liquidita;

  return (
    <>
      {passi.length ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatTile label="Passi al giorno" value={numero(sommaPassi / passi.length)} hint={`su ${quante(passi.length, "giorno misurato", "giorni misurati")}`} />
            <StatTile label="Giorno migliore" value={numero(migliore.passi)} hint={dataPiena(migliore.data)} tone="brand" />
          </div>
          <Scheda titolo="Passi" sotto="Gli ultimi 30 giorni misurati nel periodo">
            <Colonne
              dati={passi.slice(-30).map((m) => ({ label: formatDate(m.data), data: m.data, valore: m.passi }))}
              formato={(v) => `${numero(v)} passi`}
              titolo={(r) => dataPiena(r.data)}
            />
          </Scheda>
        </>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Misura titolo="Peso" righe={misure.filter((m) => m.peso)} campo="peso" unita="kg" decimali={1} />
        <Misura titolo="Battito a riposo" righe={misure.filter((m) => m.battito)} campo="battito" unita="bpm" />
      </div>

      {misure.length ? null : (
        <div className="card-surface">
          <EmptyState icon={HeartPulse} title="Nessuna misura nel periodo" description="Passi, peso e battito compaiono qui quando arrivano dall'app Salute dell'iPhone." />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Scheda titolo="Patrimonio" sotto={ultimo ? `Portafoglio e liquidità al ${dataPiena(ultimo.data)}` : "Aggiungi un saldo in Trading per seguirlo"}>
          {saldi.length > 1 ? (
            <div className="mb-4">
              <Linee altezza={170} punti={saldi.length <= 40} dati={saldi.map((s) => ({ label: formatDate(s.data), data: s.data, valore: somma(s) }))} titolo={(r) => dataPiena(r.data)} />
            </div>
          ) : null}
          {ultimo ? (
            <Dati
              righe={[
                { nome: "Totale", valore: formatEuro(somma(ultimo), 2) },
                { nome: "Investito", valore: somma(ultimo) ? `${numero((ultimo.investimenti / somma(ultimo)) * 100)}%` : "—" },
                saldi.length > 1 && { nome: `Dal ${dataPiena(primo.data)}`, valore: segno(somma(ultimo) - somma(primo), euro) },
              ]}
            />
          ) : null}
        </Scheda>

        <Scheda titolo="Casa, auto e salute" sotto="Nel periodo scelto">
          <Dati
            righe={[
              { nome: "Speso per la casa", valore: euro(spesaDi("Casa")) },
              { nome: "Speso per l'auto", valore: euro(spesaDi("Auto")) },
              { nome: "Speso per la salute", valore: euro(spesaDi("Salute")) },
              { nome: "Visite ed esami", valore: fatte.length },
              { nome: "Manutenzioni", sotto: costoLavori ? `costate ${euro(costoLavori)}` : null, valore: lavori.length },
              ...veicoli.filter((v) => Number(v.km) > 0).map((v) => ({ nome: v.nome, valore: `${numero(Number(v.km))} km` })),
              { nome: "Documenti", sotto: scaduti ? quante(scaduti, "scaduto", "scaduti") : null, valore: documenti.length },
            ]}
          />
        </Scheda>
      </div>
    </>
  );
}
