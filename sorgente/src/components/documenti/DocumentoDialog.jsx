import { useEffect, useState } from "react";
import { dati } from "@/lib/dati";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { Field, SelectField } from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const TIPI = [
  "Carta d'identità",
  "Passaporto",
  "Patente",
  "Tessera sanitaria",
  "Contratto di affitto",
  "Assicurazione",
  "Certificato",
  "Altro",
];

const blank = () => ({ tipo: "Carta d'identità", numero: "", ente: "", data_scadenza: "", note: "" });

export default function DocumentoDialog({ open, onOpenChange, initial, onSaved }) {
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...blank(), ...initial } : blank());
  }, [open, initial]);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    if (!form.tipo) {
      toast.error("Scegli il tipo di documento");
      return;
    }
    setSaving(true);
    if (initial?.id) {
      await dati.Documento.update(initial.id, form);
    } else {
      await dati.Documento.create(form);
    }
    setSaving(false);
    toast.success(initial?.id ? "Documento aggiornato" : "Documento aggiunto");
    onOpenChange(false);
    onSaved?.();
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial?.id ? "Modifica documento" : "Nuovo documento"}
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
      <Field label="Tipo">
        <SelectField value={form.tipo} onChange={set("tipo")} options={TIPI} />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Numero">
          <Input value={form.numero} onChange={(event) => set("numero")(event.target.value)} placeholder="Es. CA12345AA" />
        </Field>
        <Field label="Scadenza">
          <Input
            type="date"
            value={form.data_scadenza || ""}
            onChange={(event) => set("data_scadenza")(event.target.value)}
          />
        </Field>
      </div>
      <Field label="Ente / emittente">
        <Input
          value={form.ente}
          onChange={(event) => set("ente")(event.target.value)}
          placeholder="Es. Comune di Milano"
        />
      </Field>
      <Field label="Note">
        <Textarea value={form.note} onChange={(event) => set("note")(event.target.value)} rows={2} />
      </Field>
    </ResponsiveDialog>
  );
}