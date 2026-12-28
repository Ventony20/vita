import { useEffect, useState } from "react";
import { dati } from "@/lib/dati";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { Field, SelectField } from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { areaMeta, AREE, CATEGORIE, RICORRENZE, todayISO } from "@/lib/vita";
import { suggerisci } from "@/lib/suggerisci";

const DEFAULT_CATEGORY = {
  Casa: "Bolletta",
  Auto: "Bollo",
  Salute: "Visita",
  Documenti: "Documento",
  Abbonamenti: "Abbonamento",
  Personale: "Altro",
};

function blank(area = "Casa") {
  return {
    titolo: "",
    area,
    categoria: DEFAULT_CATEGORY[area] || "Altro",
    importo: "",
    data_scadenza: todayISO(),
    stato: "Da pagare",
    data_pagamento: "",
    ricorrenza: "Una tantum",
    fornitore: "",
    note: "",
  };
}

export default function ScadenzaDialog({ open, onOpenChange, initial, defaultArea = "Casa", onSaved }) {
  const [form, setForm] = useState(blank(defaultArea));
  const [saving, setSaving] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...blank(initial.area || defaultArea), ...initial, importo: initial.importo ?? "" } : blank(defaultArea));
    setSuggestion(null);
    setTouched(false);
  }, [open, initial, defaultArea]);

  const set = (key, manual = false) => (value) => {
    if (manual) setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  function analyze() {
    const titolo = form.titolo.trim();
    if (initial?.id || touched || titolo.length < 3) return;
    const result = suggerisci(titolo, form.fornitore);
    setSuggestion(result && (result.area !== form.area || result.categoria !== form.categoria) ? result : null);
  }

  function applySuggestion() {
    if (!suggestion) return;
    setForm((prev) => ({
      ...prev,
      area: suggestion.area,
      categoria: suggestion.categoria,
      ricorrenza: suggestion.ricorrenza,
    }));
    setSuggestion(null);
  }

  async function save() {
    if (!form.titolo.trim() || !form.data_scadenza) {
      toast.error("Inserisci titolo e data di scadenza");
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      titolo: form.titolo.trim(),
      importo: form.importo === "" ? 0 : Number(form.importo),
      data_pagamento: form.stato === "Pagato" ? form.data_pagamento || todayISO() : "",
    };
    if (initial?.id) {
      await dati.Scadenza.update(initial.id, payload);
    } else {
      await dati.Scadenza.create(payload);
    }
    setSaving(false);
    toast.success(initial?.id ? "Scadenza aggiornata" : "Scadenza aggiunta");
    onOpenChange(false);
    onSaved?.();
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial?.id ? "Modifica scadenza" : "Nuova scadenza"}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Annulla
          </Button>
          <Button onClick={save} disabled={saving} className="w-full sm:w-auto">
            {saving ? "Salvo…" : "Salva"}
          </Button>
        </>
      }
    >
      <Field label="Titolo">
        <Input
          value={form.titolo}
          onChange={(event) => set("titolo")(event.target.value)}
          onBlur={analyze}
          placeholder="Es. Bolletta luce"
        />
      </Field>

      {suggestion ? (
        <div className="flex items-center gap-2 rounded-2xl border border-brand/30 bg-brand/10 px-3 py-2">
          <Sparkles className="h-4 w-4 shrink-0 text-brand" />
          <p className="min-w-0 flex-1 text-xs text-foreground">
            Suggerito: <span className="font-semibold">{suggestion.area}</span> · {suggestion.categoria} ·{" "}
            {suggestion.ricorrenza}
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={applySuggestion}
            className="h-7 shrink-0 px-2 text-xs font-semibold text-brand"
          >
            Applica
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Area">
          <SelectField value={form.area} onChange={set("area", true)} options={AREE} etichetta={(area) => areaMeta(area).label} />
        </Field>
        <Field label="Categoria">
          <SelectField value={form.categoria} onChange={set("categoria", true)} options={CATEGORIE} />
        </Field>
        <Field label="Importo (€)">
          <Input
            type="number"
            inputMode="decimal"
            step="0.01"
            value={form.importo}
            onChange={(event) => set("importo")(event.target.value)}
            placeholder="0"
          />
        </Field>
        <Field label="Scadenza">
          <Input
            type="date"
            value={form.data_scadenza || ""}
            onChange={(event) => set("data_scadenza")(event.target.value)}
          />
        </Field>
        <Field label="Stato">
          <SelectField value={form.stato} onChange={set("stato")} options={["Da pagare", "Pagato"]} />
        </Field>
        <Field label="Ricorrenza">
          <SelectField value={form.ricorrenza} onChange={set("ricorrenza")} options={RICORRENZE} />
        </Field>
        <Field label="Fornitore">
          <Input
            value={form.fornitore}
            onChange={(event) => set("fornitore")(event.target.value)}
            onBlur={analyze}
            placeholder="Es. Enel, Agenzia entrate"
          />
        </Field>
        {form.stato === "Pagato" ? (
          <Field label="Data pagamento">
            <Input
              type="date"
              value={form.data_pagamento || ""}
              onChange={(event) => set("data_pagamento")(event.target.value)}
            />
          </Field>
        ) : null}
      </div>

      <Field label="Note">
        <Textarea
          value={form.note}
          onChange={(event) => set("note")(event.target.value)}
          rows={2}
          placeholder="Facoltativo"
        />
      </Field>
    </ResponsiveDialog>
  );
}