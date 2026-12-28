import { Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { daysUntil, dueLabel, formatDate, formatEuro } from "@/lib/vita";
import { RecordRow } from "@/components/common/RecordCard";
import RowActions from "@/components/common/RowActions";

export default function ManutenzioneRow({ item, onEdit, onDelete }) {
  const giorni = item.prossima_data ? daysUntil(item.prossima_data) : null;

  return (
    <RecordRow
      leading={
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <Wrench className="h-4 w-4" />
        </span>
      }
      title={item.oggetto}
      meta={[item.descrizione, item.eseguita_da, item.data ? formatDate(item.data) : null]
        .filter(Boolean)
        .join(" · ")}
      right={
        <>
          <p className="tabular text-sm font-semibold text-foreground">{formatEuro(item.costo)}</p>
          {item.prossima_data ? (
            <p
              className={cn(
                "text-[11px] font-medium",
                giorni !== null && giorni < 0
                  ? "text-destructive"
                  : giorni !== null && giorni <= 30
                    ? "text-amber-400"
                    : "text-muted-foreground"
              )}
            >
              prossima {dueLabel(giorni)}
            </p>
          ) : null}
        </>
      }
      actions={<RowActions onEdit={onEdit} onDelete={onDelete} />}
    />
  );
}