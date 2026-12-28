import { useEffect, useLayoutEffect, useRef } from "react";

const BORDO = 20; // ai lati dello schermo iPhone usa già il gesto "indietro"
const MINIMO = 60; // px da percorrere per cambiare pagina
const RAPIDO = 0.3; // px/ms: un colpo di dito veloce basta anche se corto

const fermo = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Cambia sezione scorrendo la pagina di lato: il dito verso sinistra porta alla sezione
 * successiva della barra, verso destra alla precedente. Dalla prima, che non ne ha una
 * precedente, entrambi i versi portano alla seconda.
 * Restituisce il ref da mettere sul contenuto della pagina.
 */
export function useSwipePagine({ percorsi, attiva, vai }) {
  const ref = useRef(null);
  const entrata = useRef(0); // da che lato entra la prossima pagina: 1 destra, -1 sinistra
  const stato = useRef();
  stato.current = { percorsi, attiva, vai };

  useLayoutEffect(() => {
    const verso = entrata.current;
    entrata.current = 0;
    const el = ref.current;
    el.style.transform = "";
    if (!verso || fermo()) return;
    el.animate(
      [
        { transform: `translateX(${verso * 35}%)`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  }, [attiva]);

  useEffect(() => {
    const el = ref.current;
    let tocco = null;

    const meta = (dx) => {
      const { percorsi: lista, attiva: qui } = stato.current;
      if (qui < 0) return undefined;
      return lista[dx < 0 ? qui + 1 : qui === 0 ? 1 : qui - 1];
    };

    const torna = () => {
      const da = el.style.transform;
      el.style.transform = "";
      if (da && !fermo()) el.animate([{ transform: da }, { transform: "none" }], { duration: 220, easing: "ease-out" });
    };

    const inizio = (e) => {
      if (tocco?.orizzontale) torna();
      tocco = null;
      const { clientX: x, clientY: y } = e.touches[0];
      const occupato = e.target.closest(".scroll-x, input, textarea");
      if (e.touches.length > 1 || occupato || x < BORDO || x > window.innerWidth - BORDO) return;
      tocco = { x, y, dx: 0, ora: e.timeStamp, orizzontale: false };
    };

    const mossa = (e) => {
      if (!tocco) return;
      const dx = e.touches[0].clientX - tocco.x;
      const dy = e.touches[0].clientY - tocco.y;
      if (!tocco.orizzontale) {
        if (Math.hypot(dx, dy) < 8) return;
        // se il dito va soprattutto in verticale è un normale scorrimento
        if (Math.abs(dx) < Math.abs(dy) * 1.3) {
          tocco = null;
          return;
        }
        tocco.orizzontale = true;
      }
      if (e.cancelable) e.preventDefault();
      tocco.dx = dx;
      // in fondo all'elenco la pagina oppone resistenza
      if (!fermo()) el.style.transform = `translateX(${meta(dx) ? dx : dx / 5}px)`;
    };

    const fine = (e) => {
      const t = tocco;
      tocco = null;
      if (!t?.orizzontale) return;
      const lontano = Math.abs(t.dx) > MINIMO;
      const veloce = Math.abs(t.dx) > 25 && Math.abs(t.dx) / (e.timeStamp - t.ora) > RAPIDO;
      const dove = meta(t.dx);
      if (e.type === "touchcancel" || !dove || !(lontano || veloce)) {
        torna();
        return;
      }
      entrata.current = t.dx < 0 ? 1 : -1;
      stato.current.vai(dove);
    };

    el.addEventListener("touchstart", inizio, { passive: true });
    el.addEventListener("touchmove", mossa, { passive: false });
    el.addEventListener("touchend", fine);
    el.addEventListener("touchcancel", fine);
    return () => {
      el.removeEventListener("touchstart", inizio);
      el.removeEventListener("touchmove", mossa);
      el.removeEventListener("touchend", fine);
      el.removeEventListener("touchcancel", fine);
    };
  }, []);

  return ref;
}
