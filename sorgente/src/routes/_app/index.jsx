import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { leggiNome } from "@/lib/dati";
import { useCollection } from "@/hooks/use-collection";
import { daysUntil, formatDate, monthLabel, sum, todayISO } from "@/lib/vita";
import AvvisiTelefono from "@/components/dashboard/AvvisiTelefono";
import StatusHeader from "@/components/dashboard/StatusHeader";
import MonthRingCard from "@/components/dashboard/MonthRingCard";
import SpendBarsCard from "@/components/dashboard/SpendBarsCard";
import DeadlineFeed from "@/components/dashboard/DeadlineFeed";
import DomainSummary from "@/components/dashboard/DomainSummary";
import OnboardingCard from "@/components/dashboard/OnboardingCard";
import ScadenzaDialog from "@/components/scadenze/ScadenzaDialog";
import DocumentoDialog from "@/components/documenti/DocumentoDialog";

export const Route = createFileRoute("/_app/")({
  component: DashboardPage,
});

const FATTORE_MENSILE = {
  Mensile: 1,
  Bimestrale: 0.5,
  Trimestrale: 1 / 3,
  Semestrale: 1 / 6,
  Annuale: 1 / 12,
};

function monthSeries(count) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleDateString("it-IT", { month: "short" }).replace(".", ""),
    };
  });
}

function DashboardPage() {
  const scadenze = useCollection("Scadenza", {}, { sort: "data_scadenza" });
  const visite = useCollection("Visita", {}, { sort: "-data" });
  const veicoli = useCollection("Veicolo", {}, { sort: "-created_date" });

  const [scadenzaDialog, setScadenzaDialog] = useState({ open: false, initial: null });
  const [documentoOpen, setDocumentoOpen] = useState(false);

  const oggi = todayISO();
  const mese = oggi.slice(0, 7);

  const delMese = scadenze.items.filter((item) => item.data_scadenza?.startsWith(mese));
  const totale = sum(delMese);
  const pagato = sum(delMese.filter((item) => item.stato === "Pagato"));
  const aperte = scadenze.items.filter((item) => item.stato !== "Pagato");
  const daPagare = totale - pagato;

  const lateCount = aperte.filter((item) => item.data_scadenza && item.data_scadenza < oggi).length;
  const soonCount = aperte.filter((item) => {
    const giorni = daysUntil(item.data_scadenza);
    return giorni !== null && giorni >= 0 && giorni <= 7;
  }).length;

  const settimane = [0, 1, 2, 3].map(
    (settimana) =>
      aperte.filter((item) => {
        const giorni = daysUntil(item.data_scadenza);
        return giorni !== null && giorni >= settimana * 7 && giorni < (settimana + 1) * 7;
      }).length
  );

  const mesi = monthSeries(6);
  const serie = mesi.map((m) => sum(scadenze.items.filter((item) => item.data_scadenza?.startsWith(m.key))));

  const prossimaAuto = aperte.find((item) => item.area === "Auto");
  const prossimaVisita = visite.items
    .filter((item) => item.prossima_data && item.prossima_data >= oggi)
    .sort((a, b) => (a.prossima_data < b.prossima_data ? -1 : 1))[0];
  const abbonamentiMensile = scadenze.items
    .filter((item) => item.area === "Abbonamenti")
    .reduce((tot, item) => tot + Number(item.importo || 0) * (FATTORE_MENSILE[item.ricorrenza] ?? 0), 0);

  const domini = [
    {
      icon: "Car",
      label: "Auto",
      to: "/auto",
      detail: veicoli.items[0]?.nome
        ? `${veicoli.items[0].nome}${veicoli.items[0].targa ? ` · ${veicoli.items[0].targa}` : ""}`
        : "Nessun veicolo",
      amount: prossimaAuto?.importo || 0,
      hint: prossimaAuto ? formatDate(prossimaAuto.data_scadenza) : "—",
      soft: "bg-sky-500/12",
      text: "text-sky-400",
    },
    {
      icon: "HeartPulse",
      label: "Salute",
      to: "/salute",
      detail: prossimaVisita?.titolo || "Nessun controllo fissato",
      value: prossimaVisita ? formatDate(prossimaVisita.prossima_data) : "—",
      hint: "prossimo",
      soft: "bg-rose-500/12",
      text: "text-rose-400",
    },
    {
      icon: "Repeat",
      label: "Subscriptions",
      to: "/abbonamenti",
      detail: `${scadenze.items.filter((item) => item.area === "Abbonamenti").length} servizi`,
      amount: abbonamentiMensile,
      decimals: 2,
      hint: "al mese",
      soft: "bg-warn-soft",
      text: "text-amber-400",
    },
  ];

  function openSpesa() {
    setScadenzaDialog({
      open: true,
      initial: { titolo: "", stato: "Pagato", data_scadenza: oggi, data_pagamento: oggi },
    });
  }

  return (
    <div className="space-y-5">
      <AvvisiTelefono key={scadenze.items.length} />
      <StatusHeader
        nome={leggiNome()}
        pending={daPagare}
        lateCount={lateCount}
        soonCount={soonCount}
        onSpesa={openSpesa}
        onScadenza={() => setScadenzaDialog({ open: true, initial: null })}
        onDocumento={() => setDocumentoOpen(true)}
      />

      {!scadenze.loading && scadenze.items.length === 0 ? (
        <OnboardingCard onScadenza={() => setScadenzaDialog({ open: true, initial: null })} />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <DeadlineFeed items={aperte.slice(0, 6)} weekly={settimane} />
        </div>
        <div className="min-w-0 space-y-4">
          <MonthRingCard month={monthLabel()} paid={pagato} total={totale} openCount={delMese.length - delMese.filter((item) => item.stato === "Pagato").length} />
          <SpendBarsCard values={serie} labels={mesi.map((m) => m.label)} title="Spese totali" sub="Ultimi 6 mesi" />
          <DomainSummary items={domini} />
        </div>
      </div>

      <ScadenzaDialog
        open={scadenzaDialog.open}
        onOpenChange={(open) => setScadenzaDialog((prev) => ({ ...prev, open }))}
        initial={scadenzaDialog.initial}
        onSaved={scadenze.reload}
      />
      <DocumentoDialog
        open={documentoOpen}
        onOpenChange={setDocumentoOpen}
        onSaved={() => {}}
      />
    </div>
  );
}