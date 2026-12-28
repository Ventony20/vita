import { useCollection } from "@/hooks/use-collection";
import { nelTratto, totale } from "@/lib/statistiche";
import { formatDate, formatEuro } from "@/lib/vita";
import { Linee } from "@/components/statistiche/grafici";
import { Dati, Scheda, dataPiena, euro, numero, quante } from "@/components/statistiche/pezzi";

const segno = (v, testo) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${testo(Math.abs(v))}`;

export default function Vita({ righe, tratto, oggi }) {
  const saldi = useCollection("Saldo", {}, { sort: "data" }).items;
  const visite = useCollection("Visita", {}, { sort: "data" }).items;
  const interventi = useCollection("Manutenzione", {}, { sort: "data" }).items;
  const veicoli = useCollection("Veicolo").items;
  const documenti = useCollection("Documento").items;

  const fatte = nelTratto(visite.filter((v) => v.data), tratto);
  const lavori = nelTratto(interventi.filter((i) => i.data), tratto);
  const costoLavori = totale(lavori.map((l) => ({ importo: Number(l.costo) || 0 })));
  const spesaDi = (area) => totale(righe.filter((r) => r.area === area));
  const scaduti = documenti.filter((d) => d.data_scadenza && d.data_scadenza < oggi).length;
  const primo = saldi[0];
  const ultimo = saldi.at(-1);
  const somma = (s) => s.investimenti + s.liquidita;

  return (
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
  );
}
