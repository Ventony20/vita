import { toast } from "sonner";
import { cercaAggiornamento } from "@/lib/aggiorna";
import { leggiArrivi } from "@/lib/arrivi";
import { decifra } from "@/lib/cifra";
import { applicaArrivi, leggiCollegamento, scriviCollegamento } from "@/lib/dati";
import { todayISO } from "@/lib/vita";

const AVVISO = "vita-avviso";
const staScrivendo = () => document.querySelector('[role="dialog"], [role="alertdialog"]');

async function scarica(nome) {
  const risposta = await fetch(`./posta/${nome}`, { cache: "no-store" });
  if (!risposta.ok) throw new Error(`${nome}: ${risposta.status}`);
  return risposta.text();
}

/**
 * Scarica gli aggiornamenti cifrati non ancora aperti e li aggiunge.
 * Restituisce null se il telefono non è collegato, altrimenti quante voci sono cambiate e quanti file non si aprono.
 */
export async function ritiraPosta() {
  if (!leggiCollegamento()) return null;
  const { file } = JSON.parse(await scarica("indice.json"));
  const esito = { cambiate: 0, doppioni: [], chiusi: 0 };
  for (const nome of file.filter((f) => !leggiCollegamento().letti.includes(f))) {
    let testo;
    const busta = await scarica(nome);
    try {
      testo = await decifra(busta, leggiCollegamento().privata, nome);
    } catch {
      esito.chiusi += 1; // scritto per un'altra chiave
      continue;
    }
    const arrivi = leggiArrivi(testo);
    if (!arrivi) {
      // serve una versione più nuova: resta da leggere, si riprova dopo l'aggiornamento
      cercaAggiornamento().catch(() => {});
      break;
    }
    if (staScrivendo()) break;
    const { nuove, unite, giorni, doppioni } = applicaArrivi(arrivi);
    esito.cambiate += nuove + unite + giorni;
    esito.doppioni.push(...doppioni.map((v) => v.titolo));
    const collegamento = leggiCollegamento();
    scriviCollegamento({ ...collegamento, letti: [...collegamento.letti, nome], ultimo: todayISO() });
  }
  return esito;
}

let inCorso = false;

async function controlla() {
  if (inCorso || document.hidden || staScrivendo()) return;
  inCorso = true;
  try {
    const esito = await ritiraPosta();
    if (!esito?.cambiate && !esito?.doppioni.length) return;
    sessionStorage.setItem(AVVISO, JSON.stringify(esito));
    window.location.reload();
  } catch {
    // senza rete o archivio pieno: si riprova alla prossima apertura
  } finally {
    inCorso = false;
  }
}

/** All'apertura e a ogni ritorno nell'app. */
export function avviaPosta() {
  const avviso = JSON.parse(sessionStorage.getItem(AVVISO) || "null");
  if (avviso) {
    sessionStorage.removeItem(AVVISO);
    const description = avviso.doppioni.length ? `Già presenti, non aggiunte: ${avviso.doppioni.join(", ")}` : undefined;
    setTimeout(() => toast.success(avviso.cambiate === 1 ? "1 novità aggiunta" : `${avviso.cambiate} novità aggiunte`, { description, duration: 8000 }), 300);
  }
  controlla();
  document.addEventListener("visibilitychange", controlla);
}
