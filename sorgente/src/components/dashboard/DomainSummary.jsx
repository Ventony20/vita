import { Link } from "@tanstack/react-router";
import { Car, HeartPulse, Repeat, ChevronRight } from "lucide-react";
import { formatEuro } from "@/lib/vita";

const ICONS = { Car, HeartPulse, Repeat };

export default function DomainSummary({ items = [] }) {
  return (
    <div className="card-surface divide-y divide-border">
      {items.map((item) => {
        const Icon = ICONS[item.icon] || Repeat;
        return (
          <Link
            key={item.label}
            to={item.to}
            className="flex items-center gap-3 px-5 py-4 transition-colors first:rounded-t-[1.75rem] last:rounded-b-[1.75rem] hover:bg-white/5"
          >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.soft}`}>
              <Icon className={`h-[18px] w-[18px] ${item.text}`} strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">{item.label}</p>
              <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
            </div>
            <div className="text-right">
              <p className="tabular text-sm font-semibold text-foreground">
                {item.amount !== undefined ? formatEuro(item.amount, item.decimals || 0) : item.value}
              </p>
              <p className="text-[11px] text-muted-foreground">{item.hint}</p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
          </Link>
        );
      })}
    </div>
  );
}