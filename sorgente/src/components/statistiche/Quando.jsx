import { useState } from "react";
import { calendario, perGiornoSettimana, perParteDelMese } from "@/lib/statistiche";
import { Button } from "@/components/ui/button";
import { Calendario, Colonne } from "@/components/statistiche/grafici";
import { Scelte, Scheda, dataPiena, euro, quante } from "@/components/statistiche/pezzi";

const GIORNI = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
const GRANDE = 100;

export default function Quando({ righe, tratto, apri }) {
  const [filtro, setFiltro] = useState("tutte");
  const [scelto, setScelto] = useState(null);
  const usate = filtro === "tutte" ? righe : righe.filter((r) => r.importo <= GRANDE);

  const cal = calendario(usate, tratto);
  const settimana = perGiornoSettimana(usate, tratto).map((g, i) => ({ ...g, label: GIORNI[i].slice(0, 3), nome: GIORNI[i], valore: g.media }));
  const parti = perParteDelMese(usate, tratto).map((p) => ({ ...p, label: p.da === 22 ? "dal 22" : `${p.da}–${p.a}`, valore: p.media }));
  const massimo = (elenco, campo) => elenco.reduce((m, x) => (x[campo] > m[campo] ? x : m));
  const caro = massimo(settimana, "media");
  const pieno = massimo(settimana, "quante");
  const giorno = cal.settimane.flat().find((g) => g && g.data === scelto);

  return (
    <>
      <Scelte
        etichetta="Quali spese"
        opzioni={[{ id: "tutte", nome: "Tutte le spese" }, { id: "piccole", nome: `Solo fino a ${GRANDE} €` }]}
        valore={filtro}
        onChange={setFiltro}
      />

      <Scheda titolo="Calendario" sotto="Una casella al giorno: tocca per vedere quanto">
        <Calendario key={`${tratto.da}${tratto.a}`} {...cal} scelto={scelto} scegli={(g) => setScelto(g.data)} />
        {giorno ? (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-sm">
              <span className="font-semibold">{dataPiena(giorno.data)}</span>
              <span className="block text-xs text-muted-foreground">
                {giorno.quante ? `${euro(giorno.totale)} in ${quante(giorno.quante, "pagamento", "pagamenti")}` : "Nessuna spesa"}
              </span>
            </p>
            {giorno.quante ? (
              <Button size="sm" variant="outline" onClick={() => apri({ titolo: dataPiena(giorno.data), righe: usate.filter((r) => r.data === giorno.data) })}>
                Vedi le spese
              </Button>
            ) : null}
          </div>
        ) : null}
      </Scheda>

      <div className="grid gap-4 lg:grid-cols-2">
        <Scheda titolo="Giorni della settimana" sotto="Quanto spendi in media in quel giorno">
          <Colonne dati={settimana} titolo={(r) => `${r.nome} · ${quante(r.quante, "pagamento", "pagamenti")}`} evidenzia={(r) => r.label === caro.label} />
          {usate.length ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Il giorno più caro è {caro.nome.toLowerCase()}, quello con più pagamenti è {pieno.nome.toLowerCase()} ({pieno.quante}).
            </p>
          ) : null}
        </Scheda>
        <Scheda titolo="Parte del mese" sotto="Media al giorno, dall'inizio alla fine del mese">
          <Colonne dati={parti} titolo={(r) => `Giorni ${r.da}–${r.a} · ${quante(r.quante, "pagamento", "pagamenti")}`} evidenzia={(r) => r.media === massimo(parti, "media").media} />
        </Scheda>
      </div>
      <p className="px-1 text-xs text-muted-foreground">
        Per i pagamenti presi dall'estratto conto vale la data di registrazione, che può arrivare qualche giorno dopo l'acquisto.
      </p>
    </>
  );
}
