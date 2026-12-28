import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { areaMeta, daysUntil, deadlineTone, dueLabel, formatDate, formatEuro, todayISO } from "@/lib/vita";
import { RecordRow } from "@/components/common/RecordCard";
import RowActions from "@/components/common/RowActions";

const TONE_TEXT = {
  late: "text-destructive",
  soon: "text-amber-400",
  ok: "text-muted-foreground",
  paid: "text-brand",
};

export default function ScadenzaRow({ item, onEdit, onDelete, onToggle, esteso }) {
  const paid = item.stato === "Pagato";
  const days = daysUntil(item.data_scadenza);
  const tone = deadlineTone(days, paid);
  const area = areaMeta(item.area);
  const altroAnno = item.data_scadenza?.slice(0, 4) !== todayISO().slice(0, 4);

  return (
    <RecordRow
      esteso={esteso}
      leading={
        <button
          type="button"
          onClick={() => onToggle(item)}
          aria-label={paid ? "Segna come da pagare" : "Segna come pagato"}
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors",
            paid
              ? "border-brand bg-brand text-brand-foreground"
              : "border-white/25 bg-white/5 text-transparent hover:border-brand"
          )}
        >
          <Check className="h-4 w-4" strokeWidth={3} />
        </button>
      }
      title={item.titolo}
      meta={`${area.label}${item.categoria && !esteso ? ` · ${item.categoria}` : ""} · ${formatDate(item.data_scadenza, altroAnno ? { year: "numeric" } : {})}`}
      right={
        <>
          <p className="tabular text-sm font-semibold text-foreground">{formatEuro(item.importo, Number.isInteger(Number(item.importo) || 0) ? 0 : 2)}</p>
          <p className={cn("text-[11px] font-medium", TONE_TEXT[tone])}>{paid ? "pagato" : dueLabel(days)}</p>
        </>
      }
      actions={<RowActions onEdit={onEdit} onDelete={onDelete} />}
    />
  );
}