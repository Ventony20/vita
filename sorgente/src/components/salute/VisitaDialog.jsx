import { useEffect, useState } from "react";
import { dati } from "@/lib/dati";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { Field, SelectField } from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { todayISO } from "@/lib/vita";

const TIPI = ["Visita", "Esame", "Vaccino", "Terapia", "Altro"];

const blank = () => ({
  tipo: "Visita",
  titolo: "",
  medico: "",
  struttura: "",
  data: todayISO(),
  prossima_data: "",
  esito: "",
  note: "",
});

export default function VisitaDialog({ open, onOpenChange, initial, onSaved }) {
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...blank(), ...initial } : blank());
  }, [open, initial]);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    if (!form.titolo.trim()) {
      toast.error("Indica il titolo della visita");
      return;
    }
    setSaving(true);
    const payload = { ...form, titolo: form.titolo.trim() };
    if (initial?.id) {
      await dati.Visita.update(initial.id, payload);
    } else {
      await dati.Visita.create(payload);
    }
    setSaving(false);
    toast.success(initial?.id ? "Visita aggiornata" : "Visita aggiunta");
    onOpenChange(false);
    onSaved?.();
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial?.id ? "Modifica visita" : "Nuova visita"}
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
        <Field label="Tipo">
          <SelectField value={form.tipo} onChange={set("tipo")} options={TIPI} />
        </Field>
        <Field label="Titolo">
          <Input
            value={form.titolo}
            onChange={(event) => set("titolo")(event.target.value)}
            placeholder="Es. Visita dentistica"
          />
        </Field>
        <Field label="Medico">
          <Input value={form.medico} onChange={(event) => set("medico")(event.target.value)} placeholder="Dott. Rossi" />
        </Field>
        <Field label="Struttura">
          <Input
            value={form.struttura}
            onChange={(event) => set("struttura")(event.target.value)}
            placeholder="Studio / ospedale"
          />
        </Field>
        <Field label="Data">
          <Input type="date" value={form.data || ""} onChange={(event) => set("data")(event.target.value)} />
        </Field>
        <Field label="Prossimo controllo">
          <Input
            type="date"
            value={form.prossima_data || ""}
            onChange={(event) => set("prossima_data")(event.target.value)}
          />
        </Field>
      </div>

      <Field label="Esito / note cliniche">
        <Textarea value={form.esito} onChange={(event) => set("esito")(event.target.value)} rows={2} />
      </Field>
      <Field label="Note">
        <Textarea value={form.note} onChange={(event) => set("note")(event.target.value)} rows={2} />
      </Field>
    </ResponsiveDialog>
  );
}