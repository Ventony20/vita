import { createRoot } from "react-dom/client";
import { RouterProvider, createHashHistory, createRouter } from "@tanstack/react-router";
import "@fontsource-variable/inter/wght.css";
import "./index.css";
import { routeTree } from "./routeTree.gen";
import { avviaAggiornamenti } from "@/lib/aggiorna";
import { avviaPosta } from "@/lib/posta";

// Indirizzi con #: GitHub Pages serve solo index.html e non conosce le altre pagine.
const router = createRouter({ routeTree, history: createHashHistory(), scrollRestoration: true });

createRoot(document.getElementById("root")).render(<RouterProvider router={router} />);

if (import.meta.env.PROD) avviaAggiornamenti();
avviaPosta();

// Riaprendola un altro giorno, "oggi", ritardi e totali si ricalcolano.
const giorno = () => new Date().toDateString();
const aperta = giorno();
document.addEventListener("visibilitychange", () => {
  const staScrivendo = document.querySelector('[role="dialog"], [role="alertdialog"]');
  if (!document.hidden && giorno() !== aperta && !staScrivendo) window.location.reload();
});

// iPhone può ignorare user-scalable=no: qui si ferma il gesto con due dita.
document.addEventListener("gesturestart", (e) => e.preventDefault());
