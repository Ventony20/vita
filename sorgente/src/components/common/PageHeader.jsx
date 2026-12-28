export default function PageHeader({ eyebrow, title, description, children }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? <p className="label-caps">{eyebrow}</p> : null}
        <h1 className="mt-1 font-display text-[clamp(2rem,2.6vw,2.25rem)] leading-tight font-bold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}