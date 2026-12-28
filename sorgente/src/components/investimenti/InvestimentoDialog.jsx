import { useEffect, useState } from "react";
import { dati } from "@/lib/dati";
import { toast } from "sonner";
import ResponsiveDialog from "@/components/common/ResponsiveDialog";
import { Field } from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { todayISO } from "@/lib/vita";

const VUOTI = {
  Saldo: () => ({ data: todayISO(), investimenti: "", liquidita: "" }),
  Titolo: () => ({ nome: "", valore: "" }),
};

/** "1.234,56" e "1234.56" diventano 1234.56; null se non è un importo. */
function leggiNumero(testo) {
  const pulito = String(testo).trim().replace(/\s|€/g, "");
  const numero = Number(pulito.includes(",") ? pulito.replace(/\./g, "").replace(",", ".") : pulito);
  return pulito && Number.isFinite(numero) && numero >= 0 ? numero : null;
}
const scritto = (valore) => (typeof valore === "number" ? String(valore).replace(".", ",") : valore);

/** Un saldo (portafoglio e liquidità di un giorno) oppure un titolo posseduto. */
export default function InvestimentoDialog({ tipo, open, onOpenChange, initial, onSaved }) {
  const [form, setForm] = useState(VUOTI[tipo]());

  useEffect(() => {
    if (!open) return;
    const valori = { ...VUOTI[tipo](), ...initial };
    setForm({ ...valori, investimenti: scritto(valori.investimenti), liquidita: scritto(valori.liquidita), valore: scritto(valori.valore) });
  }, [open, initial, tipo]);

  const campo = (chiave) => ({ value: form[chiave] ?? "", onChange: (e) => setForm((prima) => ({ ...prima, [chiave]: e.target.value })) });

  async function save() {
    let valori;
    if (tipo === "Saldo") {
      const [investimenti, liquidita] = [leggiNumero(form.investimenti || "0"), leggiNumero(form.liquidita || "0")];
      if (!form.data || investimenti === null || liquidita === null) return void toast.error("Controlla data e importi");
      valori = { data: form.data, investimenti, liquidita };
    } else {
      const valore = form.valore === "" || form.valore === undefined ? null : leggiNumero(form.valore);
      if (!form.nome.trim()) return void toast.error("Indica il nome del titolo");
      if (valore === null && form.valore) return void toast.error("Controlla il valore");
      valori = { nome: form.nome.trim(), valore };
    }
    if (initial?.id) await dati[tipo].update(initial.id, valori);
    else await dati[tipo].create(valori);
    toast.success("Salvato");
    onOpenChange(false);
    onSaved?.();
  }

  const nomi = tipo === "Saldo" ? ["Modifica saldo", "Nuovo saldo"] : ["Modifica titolo", "Nuovo titolo"];
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial?.id ? nomi[0] : nomi[1]}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Annulla
          </Button>
          <Button onClick={save} className="w-full sm:w-auto">
            Salva
          </Button>
        </>
      }
    >
      {tipo === "Saldo" ? (
        <>
          <Field label="Data">
            <Input type="date" {...campo("data")} />
          </Field>
          <Field label="Valore del portafoglio (€)">
            <Input inputMode="decimal" placeholder="0,00" {...campo("investimenti")} />
          </Field>
          <Field label="Liquidità sul conto (€)">
            <Input inputMode="decimal" placeholder="0,00" {...campo("liquidita")} />
          </Field>
        </>
      ) : (
        <>
          <Field label="Nome">
            <Input placeholder="Es. MSCI World" {...campo("nome")} />
          </Field>
          <Field label="Quanto vale la tua quota (€, facoltativo)">
            <Input inputMode="decimal" placeholder="0,00" {...campo("valore")} />
          </Field>
        </>
      )}
    </ResponsiveDialog>
  );
}
