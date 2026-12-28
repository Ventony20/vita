import { useEffect, useState } from "react";
import { formatEuro } from "@/lib/vita";
import { useCountUp } from "@/hooks/use-count-up";

function Ring({ percent }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const [offset, setOffset] = useState(circumference);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const target = circumference * (1 - percent / 100);
    if (reduce) {
      setOffset(target);
      return;
    }
    const id = setTimeout(() => setOffset(target), 80);
    return () => clearTimeout(id);
  }, [percent, circumference]);

  return (
    <div className="relative h-[74px] w-[74px] shrink-0" role="img" aria-label={`${Math.round(percent)} percentuale pagata`}>
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={radius} fill="none" strokeWidth="6" className="stroke-border" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-brand"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)" }}
        />
      </svg>
      <span className="tabular absolute inset-0 flex items-center justify-center text-sm font-semibold text-foreground">
        {Math.round(percent)}%
      </span>
    </div>
  );
}

export default function MonthRingCard({ month, due, paid, total, openCount }) {
  const remaining = Math.max(total - paid, 0);
  const value = useCountUp(remaining);
  const percent = total > 0 ? (paid / total) * 100 : 0;

  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="label-caps">Da pagare a {month}</p>
          <p className="tabular mt-2 font-display text-[clamp(1.8rem,1.2rem+2vw,2.4rem)] font-bold leading-none tracking-tight">
            {formatEuro(value)}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">su {formatEuro(total)} previsti</p>
        </div>
        <Ring percent={percent} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="rounded-full bg-brand-soft px-2 py-1 font-medium text-brand">
          {Math.round(percent)}% pagato
        </span>
        <span className="text-muted-foreground">
          {openCount} {openCount === 1 ? "scadenza aperta" : "scadenze aperte"}
        </span>
      </div>
    </div>
  );
}