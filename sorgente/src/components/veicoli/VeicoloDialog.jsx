import { useEffect, useState } from "react";
import { dati } from "@/lib/dati";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { Field } from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const blank = () => ({
  nome: "",
  targa: "",
  km: "",
  bollo_scadenza: "",
  assicurazione_compagnia: "",
  assicurazione_scadenza: "",
  revisione_scadenza: "",
  note: "",
});

export default function VeicoloDialog({ open, onOpenChange, initial, onSaved }) {
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...blank(), ...initial, km: initial.km ?? "" } : blank());
  }, [open, initial]);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    if (!form.nome.trim()) {
      toast.error("Indica il nome del veicolo");
      return;
    }
    setSaving(true);
    const payload = { ...form, nome: form.nome.trim(), km: form.km === "" ? 0 : Number(form.km) };
    if (initial?.id) {
      await dati.Veicolo.update(initial.id, payload);
    } else {
      await dati.Veicolo.create(payload);
    }
    setSaving(false);
    toast.success(initial?.id ? "Veicolo aggiornato" : "Veicolo aggiunto");
    onOpenChange(false);
    onSaved?.();
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial?.id ? "Modifica veicolo" : "Nuovo veicolo"}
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
        <Field label="Nome / modello">
          <Input value={form.nome} onChange={(event) => set("nome")(event.target.value)} placeholder="Es. Fiat Panda" />
        </Field>
        <Field label="Targa">
          <Input
            value={form.targa}
            onChange={(event) => set("targa")(event.target.value.toUpperCase())}
            placeholder="AB123CD"
          />
        </Field>
        <Field label="Chilometri">
          <Input
            type="number"
            inputMode="numeric"
            value={form.km}
            onChange={(event) => set("km")(event.target.value)}
            placeholder="0"
          />
        </Field>
        <Field label="Bollo — scadenza">
          <Input
            type="date"
            value={form.bollo_scadenza || ""}
            onChange={(event) => set("bollo_scadenza")(event.target.value)}
          />
        </Field>
        <Field label="Compagnia assicurativa">
          <Input
            value={form.assicurazione_compagnia}
            onChange={(event) => set("assicurazione_compagnia")(event.target.value)}
            placeholder="Es. Allianz"
          />
        </Field>
        <Field label="Assicurazione — scadenza">
          <Input
            type="date"
            value={form.assicurazione_scadenza || ""}
            onChange={(event) => set("assicurazione_scadenza")(event.target.value)}
          />
        </Field>
        <Field label="Revisione — scadenza">
          <Input
            type="date"
            value={form.revisione_scadenza || ""}
            onChange={(event) => set("revisione_scadenza")(event.target.value)}
          />
        </Field>
      </div>

      <Field label="Note">
        <Textarea value={form.note} onChange={(event) => set("note")(event.target.value)} rows={2} />
      </Field>
    </ResponsiveDialog>
  );
}