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
      <div className="min-h-screen bg-background">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] flex-col border-r border-border/70 bg-card/60 px-4 py-6 backdrop-blur-xl md:flex">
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
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand/12 text-brand"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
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
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </SheetTrigger>
            </div>
          </div>
        </aside>

        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border/60 bg-background/70 px-4 pb-2.5 pt-[calc(0.65rem_+_env(safe-area-inset-top))] backdrop-blur-xl md:hidden">
          <Link to="/">
            <Wordmark className="text-xl" />
          </Link>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Altro"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-foreground"
            >
              {initials || <MoreHorizontal className="h-5 w-5" />}
            </button>
          </SheetTrigger>
        </header>

        <main className="md:pl-[236px]">
          <div className="mx-auto w-full max-w-[1180px] px-4 pb-32 pt-5 md:px-8 md:pb-16 md:pt-9">{children}</div>
        </main>

        <Link
          to="/scadenze"
          aria-label="Aggiungi scadenza"
          className="fixed bottom-[calc(5.4rem_+_env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-brand/40 md:hidden"
        >
          <Plus className="h-6 w-6" strokeWidth={2.4} />
        </Link>

        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border/70 bg-card/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
          {TABS.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-col items-center gap-1 pb-2 pt-2.5 text-[10px] font-medium tracking-wide transition-colors",
                  active ? "text-brand" : "text-muted-foreground"
                )}
              >
                <item.icon className={cn("h-[22px] w-[22px]", active && "text-brand")} strokeWidth={active ? 2.4 : 2} />
                {item.label}
              </Link>
            );
          })}
          <SheetTrigger asChild>
            <button
              type="button"
              className="flex flex-col items-center gap-1 pb-2 pt-2.5 text-[10px] font-medium tracking-wide text-muted-foreground"
            >
              <MoreHorizontal className="h-[22px] w-[22px]" strokeWidth={2} />
              Altro
            </button>
          </SheetTrigger>
        </nav>
      </div>

      <SheetContent side="right" className="w-[88%] max-w-xs overflow-y-auto border-border/70 bg-card px-4 pt-[calc(1.5rem_+_env(safe-area-inset-top))]">
        <SheetHeader className="px-1 text-left">
          <SheetTitle className="font-display text-lg">Altro</SheetTitle>
        </SheetHeader>
        <div className="mt-5 space-y-1">
          {EXTRA.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMoreOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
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