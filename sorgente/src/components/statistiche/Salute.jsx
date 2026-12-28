import { useState } from "react";
import { HeartPulse } from "lucide-react";
import { GRUPPI, MISURE, andamento, durata, giorniDi, media, nomeEsteso, perTipo, settimanaTipo, testoMisura } from "@/lib/salute";
import { nelTratto, variazione } from "@/lib/statistiche";
import { formatDate } from "@/lib/vita";
import EmptyState from "@/components/common/EmptyState";
import StatTile from "@/components/common/StatTile";
import { Colonne, Linee } from "@/components/statistiche/grafici";
import { Dati, RigaBarra, Scelte, Scheda, dataPiena, nomeMese, numero, quante } from "@/components/statistiche/pezzi";

const GIORNI = ["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"];
const PASSO = { giorno: "Giorno per giorno", settimana: "Media di ogni settimana", mese: "Media di ogni mese" };
const misuraDi = (campo) => MISURE.find((m) => m.campo === campo);

/** "+8%" senza rosso o verde: più passi è un bene, più peso dipende. */
function scarto(ora, prima) {
  const v = variazione(ora, prima);
  if (v === null) return null;
  const tondo = Math.round(v);
  return `${tondo > 0 ? "+" : tondo < 0 ? "−" : ""}${numero(Math.abs(tondo))}%`;
}

function Grafico({ misura, righe }) {
  const { campo, durata: inOre } = misura;
  const { passo, punti } = andamento(righe, campo);
  if (punti.length < 2) return null;
  const dati = punti.map((p) => ({
    data: p.data,
    valore: p.valore,
    label: passo === "mese" ? nomeMese(p.data.slice(0, 7), { month: "short", year: "2-digit" }) : formatDate(p.data),
  }));
  const comuni = {
    dati,
    altezza: 190,
    formato: (v) => testoMisura(misura, v),
    titolo: (r) => (passo === "mese" ? nomeMese(r.data.slice(0, 7)) : passo === "settimana" ? `Settimana dal ${dataPiena(r.data)}` : dataPiena(r.data)),
  };
  const valori = punti.map((p) => p.valore);
  const margine = (Math.max(...valori) - Math.min(...valori)) * 0.2 || 1;
  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">{PASSO[passo]}</p>
      {misura.tipo === "somma" ? (
        <Colonne {...comuni} {...(inOre && Math.max(...valori) >= 120 ? { formatoAsse: (v) => `${numero(v / 60, 1)}h` } : {})} />
      ) : (
        <Linee {...comuni} punti={punti.length <= 40} dominio={[Math.floor(Math.min(...valori) - margine), Math.ceil(Math.max(...valori) + margine)]} formatoAsse={(v) => numero(v, 1)} />
      )}
    </div>
  );
}

function Dettagli({ misura, righe, prima }) {
  const { campo, tipo, gruppo } = misura;
  const testo = (v) => testoMisura(misura, v);
  const valori = righe.map((r) => r[campo]);
  const alto = righe.reduce((m, r) => (r[campo] > m[campo] ? r : m));
  const basso = righe.reduce((m, r) => (r[campo] < m[campo] ? r : m));
  const mediaOra = media(valori);
  const mediaPrima = prima.length ? media(prima.map((r) => r[campo])) : null;
  const tipica = settimanaTipo(righe, campo);
  const piena = tipo === "somma" && righe.length >= 14 && tipica.every((v) => v !== null) && testo(Math.max(...tipica)) !== testo(Math.min(...tipica));
  const [su, giu] = piena ? [tipica.indexOf(Math.max(...tipica)), tipica.indexOf(Math.min(...tipica))] : [];
  const ultima = righe.at(-1);
  return (
    <Dati
      righe={[
        { nome: tipo === "somma" ? "Media al giorno" : "Media", sotto: quante(righe.length, "giorno misurato", "giorni misurati"), valore: testo(mediaOra) },
        mediaPrima !== null && { nome: "Periodo prima", sotto: scarto(mediaOra, mediaPrima) ? `${scarto(mediaOra, mediaPrima)} adesso` : null, valore: testo(mediaPrima) },
        tipo === "somma" && gruppo !== "Sonno" && { nome: "Totale", valore: testo(valori.reduce((t, v) => t + v, 0)) },
        tipo !== "somma" && { nome: "Ultima", sotto: dataPiena(ultima.data), valore: testo(ultima[campo]) },
        righe.length > 1 && { nome: "Più alto", sotto: dataPiena(alto.data), valore: testo(alto[campo]) },
        righe.length > 1 && { nome: "Più basso", sotto: dataPiena(basso.data), valore: testo(basso[campo]) },
        tipo === "ultimo" && righe.length > 1 && { nome: "Dalla prima misura", sotto: dataPiena(righe[0].data), valore: `${ultima[campo] > righe[0][campo] ? "+" : ultima[campo] < righe[0][campo] ? "−" : ""}${testo(Math.abs(ultima[campo] - righe[0][campo]))}` },
        piena && { nome: "Giorno in cui è più alto", sotto: `in media ${testo(tipica[su])}`, valore: GIORNI[su] },
        piena && { nome: "Giorno in cui è più basso", sotto: `in media ${testo(tipica[giu])}`, valore: GIORNI[giu] },
      ]}
    />
  );
}

/** Un gruppo di misure: si sceglie quale guardare tra quelle che hanno dati. */
function Gruppo({ nome, misure, prima, oggi }) {
  const presenti = MISURE.filter((m) => m.gruppo === nome && misure.some((r) => typeof r[m.campo] === "number"));
  const [scelta, setScelta] = useState(null);
  if (!presenti.length) return null;
  const misura = presenti.find((m) => m.campo === scelta) || presenti[0];
  const righe = giorniDi(misure, misura, oggi);
  return (
    <Scheda titolo={nome}>
      <div className="space-y-4">
        {presenti.length > 1 ? (
          <Scelte etichetta={nome} opzioni={presenti.map((m) => ({ id: m.campo, nome: m.nome }))} valore={misura.campo} onChange={setScelta} />
        ) : (
          <p className="text-sm font-medium">{misura.nome}</p>
        )}
        <Grafico misura={misura} righe={righe} />
        <Dettagli misura={misura} righe={righe} prima={giorniDi(prima, misura, oggi)} />
      </div>
    </Scheda>
  );
}

function Allenamenti({ righe }) {
  if (!righe.length) return null;
  const tipi = perTipo(righe);
  const minuti = righe.reduce((t, a) => t + (a.durata || 0), 0);
  return (
    <Scheda titolo="Allenamenti" sotto={`${quante(righe.length, "allenamento", "allenamenti")}, ${durata(minuti)} in tutto`}>
      <div className="space-y-4">
        {tipi.map((t) => (
          <RigaBarra
            key={t.tipo}
            nome={t.tipo}
            valore={quante(t.volte, "volta", "volte")}
            quota={(t.volte / tipi[0].volte) * 100}
            sotto={[durata(t.minuti), t.km ? `${numero(t.km, 1)} km` : null, t.kcal ? `${numero(t.kcal)} kcal` : null].filter(Boolean).join(" · ")}
          />
        ))}
      </div>
    </Scheda>
  );
}

export default function Salute({ misure, allenamenti, tratto, oggi }) {
  const righe = nelTratto(misure, tratto);
  const prima = tratto.confronto ? nelTratto(misure, tratto.confronto) : [];
  const sport = nelTratto(allenamenti, tratto);
  const riquadro = (campo, etichetta) => {
    const misura = misuraDi(campo);
    const qui = giorniDi(righe, misura, oggi);
    if (!qui.length) return null;
    const ora = media(qui.map((r) => r[campo]));
    const vecchie = giorniDi(prima, misura, oggi);
    const delta = vecchie.length ? scarto(ora, media(vecchie.map((r) => r[campo]))) : null;
    return <StatTile label={etichetta || nomeEsteso(misura)} value={testoMisura(misura, ora)} hint={delta ? `${delta} sul periodo prima` : quante(qui.length, "giorno", "giorni")} />;
  };

  if (!righe.length && !sport.length) {
    return (
      <div className="card-surface">
        <EmptyState icon={HeartPulse} title="Nessun dato di Salute nel periodo" description="Collega l'app Salute dalla sezione Salute di Vita." />
      </div>
    );
  }
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {riquadro("passi", "Passi al giorno")}
        {riquadro("sonno", "Sonno a notte")}
        {riquadro("battito")}
        {riquadro("peso", "Peso medio")}
      </div>
      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        {GRUPPI.map((nome) => <Gruppo key={nome} nome={nome} misure={righe} prima={prima} oggi={oggi} />)}
        <Allenamenti righe={sport} />
      </div>
    </>
  );
}
