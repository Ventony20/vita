import { Link } from "@tanstack/react-router";
import { ArrowRight, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OnboardingCard({ onScadenza }) {
  return (
    <section className="card-surface overflow-hidden">
      <div className="grid gap-6 p-6 sm:grid-cols-[1.3fr_1fr] sm:items-center sm:p-8">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-brand">
            <Sparkles className="h-3.5 w-3.5" />
            Inizia da qui
          </p>
          <h2 className="mt-3 font-display text-[clamp(1.4rem,2.4vw,1.9rem)] font-bold leading-tight tracking-tight">
            La tua vita, in un unico posto
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Aggiungi la prima scadenza — affitto, bolletta o bollo — e la dashboard inizierà a mostrarti quanto spendi
            e cosa sta arrivando.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button onClick={onScadenza}>
            <Plus className="mr-2 h-4 w-4" />
            Aggiungi la prima scadenza
          </Button>
          <Button asChild variant="outline">
            <Link to="/spese">
              Guarda le statistiche
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}