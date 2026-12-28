import { cn } from "@/lib/utils";

export default function RecordCard({ title, subtitle, action, children, className }) {
  return (
    <section className={className || "card-surface overflow-hidden"}>
      {title || action ? (
        <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold tracking-tight">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className={title || action ? "border-t border-border" : ""}>{children}</div>
    </section>
  );
}

export function RecordRow({ leading, title, meta, right, actions, esteso }) {
  return (
    <div className="flex items-center gap-3 border-t border-border px-4 py-3 first:border-t-0 sm:px-5">
      {leading}
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium text-foreground", !esteso && "truncate")}>{title}</p>
        {meta ? <p className={cn("text-xs text-muted-foreground", !esteso && "truncate")}>{meta}</p> : null}
      </div>
      {right ? <div className="shrink-0 text-right">{right}</div> : null}
      {actions}
    </div>
  );
}