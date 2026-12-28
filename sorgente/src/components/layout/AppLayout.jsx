import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import BackupPanel from "@/components/layout/BackupPanel";
import { leggiNome } from "@/lib/dati";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  LayoutGrid,
  CalendarClock,
  Wallet,
  Home,
  Car,
  HeartPulse,
  Repeat,
  FileText,
  Contact,
  TrendingUp,
  Plus,
  MoreHorizontal,
  ChevronRight,
} from "lucide-react";

const NAV = [
  { to: "/", label: "Panoramica", icon: LayoutGrid },
  { to: "/scadenze", label: "Scadenze", icon: CalendarClock },
  { to: "/spese", label: "Spese", icon: Wallet },
  { to: "/casa", label: "Casa", icon: Home },
  { to: "/auto", label: "Auto", icon: Car },
  { to: "/salute", label: "Salute", icon: HeartPulse },
  { to: "/abbonamenti", label: "Abbonamenti", icon: Repeat },
  { to: "/investimenti", label: "Investimenti", icon: TrendingUp },
  { to: "/documenti", label: "Documenti", icon: FileText },
  { to: "/rubrica", label: "Rubrica", icon: Contact },
];

const TABS = [
  { to: "/", label: "Oggi", icon: LayoutGrid },
  { to: "/scadenze", label: "Scadenze", icon: CalendarClock },
  { to: "/spese", label: "Spese", icon: Wallet },
  { to: "/casa", label: "Casa", icon: Home },
];

const TAB_CLASS =
  "press relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold tracking-tight";

const TAB_PATHS = TABS.map((tab) => tab.to);
const EXTRA = NAV.filter((item) => !TAB_PATHS.includes(item.to));

function useIsActive() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
}

function Wordmark({ className }) {
  return (
    <span className={cn("font-display font-extrabold tracking-tight text-foreground", className)}>
      Vita<span className="text-brand">.</span>
    </span>
  );
}

export default function AppLayout({ children }) {
  const isActive = useIsActive();
  const [moreOpen, setMoreOpen] = useState(false);

  // le sezioni fuori dalla barra stanno sotto "Altro"
  const indice = TABS.findIndex((tab) => isActive(tab.to));
  const tabAttiva = indice === -1 ? TABS.length : indice;

  const nome = leggiNome();
  const initials = nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
      <div className="min-h-screen">
        <aside className="glass fixed inset-y-3 left-3 z-30 hidden w-[236px] flex-col rounded-[2rem] px-4 py-6 md:flex">
          <Link to="/" className="px-2 py-1">
            <Wordmark className="text-2xl" />
          </Link>

          <nav className="mt-7 flex-1 space-y-1">
            {NAV.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "glass-lens text-brand"
                      : "text-muted-foreground hover:bg-white/8 hover:text-foreground"
                  )}
                >
                  <item.icon
                    className={cn("h-[18px] w-[18px] shrink-0", active ? "text-brand" : "text-muted-foreground")}
                    strokeWidth={2}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 space-y-4 border-t border-border/70 pt-4">
            <Link
              to="/scadenze"
              className="flex w-full items-center justify-center gap-2 glass-tint press rounded-full bg-primary px-3 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Aggiungi
            </Link>
            <div className="flex items-center gap-2 px-1">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/15 text-[11px] font-semibold text-brand">
                {initials || "V"}
              </div>
              <p className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">{nome}</p>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Nome e backup"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </SheetTrigger>
            </div>
          </div>
        </aside>

        <header className="scroll-edge sticky top-0 z-20 flex items-center justify-between px-4 pb-1.5 pt-[calc(0.5rem_+_env(safe-area-inset-top))] md:hidden">
          <Link to="/">
            <Wordmark className="text-xl" />
          </Link>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Altro"
              className="glass press flex h-11 w-11 items-center justify-center rounded-full text-[13px] font-semibold text-foreground"
            >
              {initials || <MoreHorizontal className="h-5 w-5" />}
            </button>
          </SheetTrigger>
        </header>

        <main className="md:pl-[248px]">
          <div className="mx-auto w-full max-w-[1180px] px-4 pb-32 pt-5 md:px-8 md:pb-16 md:pt-9">{children}</div>
        </main>

        {/* Barra galleggiante: a sinistra le sezioni, a destra il pulsante staccato, come su iOS */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 px-4 pb-[max(0.75rem,calc(env(safe-area-inset-bottom)_-_0.5rem))] md:hidden">
          <nav className="glass pointer-events-auto relative grid h-[62px] min-w-0 flex-1 grid-cols-5 rounded-full p-1">
            <span
              aria-hidden="true"
              className="tab-lens glass-lens absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] rounded-full transition-transform duration-500 ease-[cubic-bezier(0.3,1.35,0.5,1)]"
              style={{ transform: `translateX(${tabAttiva * 100}%)` }}
            />
            {TABS.map((item, index) => {
              const active = index === tabAttiva;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(TAB_CLASS, active ? "text-brand" : "text-foreground/85")}
                >
                  <item.icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 2} />
                  {item.label}
                </Link>
              );
            })}
            <SheetTrigger asChild>
              <button
                type="button"
                className={cn(TAB_CLASS, tabAttiva === TABS.length ? "text-brand" : "text-foreground/85")}
              >
                <MoreHorizontal className="h-[22px] w-[22px]" strokeWidth={2} />
                Altro
              </button>
            </SheetTrigger>
          </nav>
          <Link
            to="/scadenze"
            aria-label="Aggiungi scadenza"
            className="glass-tint press pointer-events-auto flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
          >
            <Plus className="h-6 w-6" strokeWidth={2.4} />
          </Link>
        </div>
      </div>

      <SheetContent side="right" className="w-[88%] max-w-xs overflow-y-auto px-4 pt-6">
        <SheetHeader className="px-1 text-left">
          <SheetTitle className="font-display text-lg">Altro</SheetTitle>
        </SheetHeader>
        <div className="mt-5 space-y-1">
          {EXTRA.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMoreOpen(false)}
              className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-foreground transition-colors hover:bg-white/10 active:bg-white/10"
            >
              <item.icon className="h-[18px] w-[18px] text-muted-foreground" />
              <span className="flex-1">{item.label}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground/60" />
            </Link>
          ))}
        </div>
        <BackupPanel />
      </SheetContent>
    </Sheet>
  );
}