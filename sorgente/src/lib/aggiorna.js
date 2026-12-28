/** L'app installata resta aperta per giorni: a ogni ritorno si controlla se c'è una versione nuova. */
export function avviaAggiornamenti() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {});
  document.addEventListener("visibilitychange", () => {
    // con una finestra aperta si aspetta: l'aggiornamento ricarica la pagina e si perderebbe ciò che stai scrivendo
    if (document.visibilityState === "visible" && !document.querySelector('[role="dialog"], [role="alertdialog"]')) cercaAggiornamento();
  });
}

/** Se trova una versione nuova, sw.js ricarica da solo la pagina. */
export async function cercaAggiornamento() {
  const registrazione = await navigator.serviceWorker?.getRegistration();
  await registrazione?.update();
}
