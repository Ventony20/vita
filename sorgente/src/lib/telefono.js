/** Vero quando l'app è aperta dalla schermata Home e non dentro il browser. */
export const installata = () =>
  navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;

/**
 * Consegna un file: su iPhone apre "Condividi" (Salva su File, Calendario…), altrove lo scarica.
 * Restituisce false se la persona ha annullato.
 */
export async function consegnaFile(testo, nome, tipo) {
  const file = new File([testo], nome, { type: tipo });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (errore) {
      if (errore.name === "AbortError") return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
