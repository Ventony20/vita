import { useEffect, useState } from "react";
import { dati } from "@/lib/dati";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { Field, SelectField } from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const CATEGORIE = [
  "Idraulico",
  "Elettricista",
  "Meccanico",
  "Medico",
  "Dentista",
  "Amministratore",
  "Assicurazione",
  "Fornitore",
  "Altro",
];

const AREE = ["Casa", "Auto", "Salute", "Personale"];

const blank = () => ({ nome: "", categoria: "Idraulico", area: "Casa", telefono: "", email: "", note: "" });

export default function ContattoDialog({ open, onOpenChange, initial, onSaved }) {
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...blank(), ...initial } : blank());
  }, [open, initial]);

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    if (!form.nome.trim()) {
      toast.error("Indica il nome del contatto");
      return;
    }
    setSaving(true);
    const payload = { ...form, nome: form.nome.trim() };
    if (initial?.id) {
      await dati.Contatto.update(initial.id, payload);
    } else {
      await dati.Contatto.create(payload);
    }
    setSaving(false);
    toast.success(initial?.id ? "Contatto aggiornato" : "Contatto aggiunto");
    onOpenChange(false);
    onSaved?.();
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial?.id ? "Modifica contatto" : "Nuovo contatto"}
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
      <Field label="Nome">
        <Input value={form.nome} onChange={(event) => set("nome")(event.target.value)} placeholder="Es. Mario Bianchi" />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Categoria">
          <SelectField value={form.categoria} onChange={set("categoria")} options={CATEGORIE} />
        </Field>
        <Field label="Area">
          <SelectField value={form.area} onChange={set("area")} options={AREE} />
        </Field>
        <Field label="Telefono">
          <Input
            type="tel"
            value={form.telefono}
            onChange={(event) => set("telefono")(event.target.value)}
            placeholder="333 1234567"
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={form.email}
            onChange={(event) => set("email")(event.target.value)}
            placeholder="nome@email.it"
          />
        </Field>
      </div>
      <Field label="Note">
        <Textarea value={form.note} onChange={(event) => set("note")(event.target.value)} rows={2} />
      </Field>
    </ResponsiveDialog>
  );
}