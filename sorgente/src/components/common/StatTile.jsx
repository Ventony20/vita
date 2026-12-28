import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  default: "text-foreground",
  brand: "text-brand",
  warn: "text-amber-400",
  danger: "text-destructive",
};

export default function StatTile({ label, value, hint, tone = "default", delta }) {
  const hasDelta = typeof delta === "number" && Number.isFinite(delta);

  return (
    <div className="card-surface p-4">
      <p className="label-caps">{label}</p>
      <p className={cn("tabular mt-2 font-display text-2xl font-bold leading-none tracking-tight", TONES[tone])}>
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
      {hasDelta ? (
        <p
          className={cn(
            "mt-1 inline-flex items-center gap-1 text-[11px] font-medium",
            delta > 0 ? "text-destructive" : "text-brand"
          )}
        >
          {delta > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(Math.round(delta))}%
          <span className="font-normal text-muted-foreground">vs mese scorso</span>
        </p>
      ) : null}
    </div>
  );
}