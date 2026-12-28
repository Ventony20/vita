import { Outlet, createRootRoute } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { Button } from "@/components/ui/button";

export const Route = createRootRoute({
  component: () => (
    <>
      <Outlet />
      <Toaster theme="dark" style={{ "--normal-bg": "hsl(222 24% 20% / 0.85)", "--normal-border": "hsl(0 0% 100% / 0.16)" }} toastOptions={{ className: "glass-thick !rounded-[1.5rem]" }} position="top-center" offset="calc(env(safe-area-inset-top) + 16px)" mobileOffset={{ top: "calc(env(safe-area-inset-top) + 12px)" }} />
    </>
  ),
  errorComponent: () => <Problema testo="Qualcosa non ha funzionato. I tuoi dati sono ancora sul telefono." />,
  notFoundComponent: () => <Problema testo="Questa pagina non esiste." />,
});

function Problema({ testo }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-4 px-6 py-24 text-center">
      <p className="text-muted-foreground">{testo}</p>
      <Button onClick={() => { window.location.hash = "#/"; window.location.reload(); }}>Torna all'inizio</Button>
    </div>
  );
}
