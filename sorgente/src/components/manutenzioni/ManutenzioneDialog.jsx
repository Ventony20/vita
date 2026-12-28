import { useEffect, useState } from "react";
import { dati } from "@/lib/dati";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { Field, SelectField } from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { todayISO } from "@/lib/vita";

function blank(area = "Casa") {
  return {
    area,
    oggetto: "",
    descrizione: "",
    data: todayISO(),
    costo: "",
    prossima_data: "",
    eseguita_da: "",
    note: "",
  };
}

export default function ManutenzioneDialog({ open, onOpenChange, initial, defaultArea = "Casa", onSaved }) {
  const [form, setForm] = useState(blank(defaultArea));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...blank(initial.area || defaultArea), ...initial, costo: initial.costo ?? "" } : blank(defaultArea));
  }, [open, initial, defaultArea]);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    if (!form.oggetto.trim()) {
      toast.error("Indica l'oggetto dell'intervento");
      return;
    }
    setSaving(true);
    const payload = { ...form, oggetto: form.oggetto.trim(), costo: form.costo === "" ? 0 : Number(form.costo) };
    if (initial?.id) {
      await dati.Manutenzione.update(initial.id, payload);
    } else {
      await dati.Manutenzione.create(payload);
    }
    setSaving(false);
    toast.success(initial?.id ? "Manutenzione aggiornata" : "Manutenzione registrata");
    onOpenChange(false);
    onSaved?.();
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial?.id ? "Modifica manutenzione" : "Nuova manutenzione"}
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Area">
          <SelectField value={form.area} onChange={set("area")} options={["Casa", "Auto"]} />
        </Field>
        <Field label="Oggetto">
          <Input
            value={form.oggetto}
            onChange={(event) => set("oggetto")(event.target.value)}
            placeholder="Es. Caldaia"
          />
        </Field>
      </div>

      <Field label="Intervento">
        <Input
          value={form.descrizione}
          onChange={(event) => set("descrizione")(event.target.value)}
          placeholder="Es. Controllo annuale fumi"
        />
      </Field>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Data intervento">
          <Input type="date" value={form.data || ""} onChange={(event) => set("data")(event.target.value)} />
        </Field>
        <Field label="Costo (€)">
          <Input
            type="number"
            inputMode="decimal"
            step="0.01"
            value={form.costo}
            onChange={(event) => set("costo")(event.target.value)}
            placeholder="0"
          />
        </Field>
        <Field label="Prossima manutenzione">
          <Input
            type="date"
            value={form.prossima_data || ""}
            onChange={(event) => set("prossima_data")(event.target.value)}
          />
        </Field>
        <Field label="Eseguita da">
          <Input
            value={form.eseguita_da}
            onChange={(event) => set("eseguita_da")(event.target.value)}
            placeholder="Es. Tecnico Rossi"
          />
        </Field>
      </div>

      <Field label="Note">
        <Textarea value={form.note} onChange={(event) => set("note")(event.target.value)} rows={2} />
      </Field>
    </ResponsiveDialog>
  );
}