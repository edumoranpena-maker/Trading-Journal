// Posición de scroll por VISTA de Backtesting (lista de sesiones, Rules, Journal, cada pestaña de cada trade…).
// La página usa el scroll de la ventana, que es único: este módulo lo reparte entre vistas.
//
//  · Solo la vista activa escribe su posición; al activarse otra, se restaura la suya (o 0 si es la primera vez).
//  · Como las vistas se conservan montadas (ocultas), la restauración es inmediata: no depende de que lleguen datos.
//  · Sobrevive a recargas dentro de los 30 min de contexto: se guarda (con retardo) en `ui:backtesting.vscroll`
//    de lib/persist y solo se lee si ese contexto sigue vigente. Aquí NO se borra nada de Supabase ni borradores.
//  · Mientras una restauración tras recarga espera a que la página tenga altura suficiente, no se graba
//    (una posición recortada no debe pisar la guardada) y se cancela en cuanto el usuario interactúa.
import { useLayoutEffect } from "react";
import { freshUI, setUI } from "./persist";

const SECTION = "backtesting", MAX = 40;
const mem = new Map();            // vista → y (el más antiguo se descarta primero)
let active = null, settle = null, timer = null, wired = false;

const remember = (key, y) => { mem.delete(key); mem.set(key, y); while (mem.size > MAX) mem.delete(mem.keys().next().value); persistSoon(); };
const onScroll = () => { if (active && !settle) remember(active, Math.round(window.scrollY)); };

function persistNow() {
  clearTimeout(timer); timer = null;
  if (!freshUI(SECTION)) return;             // sin contexto vigente no se resucita nada
  setUI(SECTION, s => {
    const all = { ...(s.vscroll || {}), ...Object.fromEntries(mem) }, keys = Object.keys(all);
    keys.slice(0, Math.max(0, keys.length - MAX)).forEach(k => delete all[k]);
    return { vscroll:all };
  });
}
function persistSoon() { if (!timer) timer = setTimeout(persistNow, 400); }

function wire() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  window.addEventListener("scroll", onScroll, { passive:true });
  const flush = () => { if (active) persistNow(); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  window.addEventListener("pagehide", flush);
}

function stopSettle() { if (settle) { settle(); settle = null; } }
function startSettle(y) {
  const events = ["wheel", "touchstart", "keydown", "pointerdown"];
  let tries = 0;
  const done = () => { clearInterval(id); events.forEach(e => window.removeEventListener(e, done)); settle = null; };
  const id = setInterval(() => { window.scrollTo(0, y); if (Math.abs(window.scrollY - y) < 2 || ++tries > 25) done(); }, 100);
  events.forEach(e => window.addEventListener(e, done, { passive:true }));
  settle = done;
}

// Activa una vista y restaura su posición. Devuelve la función que la desactiva.
export function enterView(key) {
  wire(); stopSettle();
  active = key;
  let y = mem.get(key);
  if (y === undefined) {                      // recarga: se recupera del contexto guardado, si sigue vigente
    y = freshUI(SECTION)?.vscroll?.[key];
    if (y !== undefined) mem.set(key, y);
  }
  y = y || 0;
  window.scrollTo(0, y);
  if (y > 0 && Math.abs(window.scrollY - y) > 2) startSettle(y);
  return () => { if (active === key) { active = null; stopSettle(); } };
}
export function useViewScroll(key) {
  useLayoutEffect(() => (key ? enterView(key) : undefined), [key]);
}

// Fija de antemano la posición con la que se abrirá una vista (p. ej. el final del documento anterior al retroceder).
export function presetView(key, y) { mem.delete(key); mem.set(key, Math.round(y)); }

// Olvida las posiciones de las vistas cuyo nombre empieza por `prefix` (p. ej. al cerrar un documento).
export function forgetViews(prefix) {
  [...mem.keys()].filter(k => k.startsWith(prefix)).forEach(k => mem.delete(k));
  if (!freshUI(SECTION)) return;
  setUI(SECTION, s => ({ vscroll:Object.fromEntries(Object.entries(s.vscroll || {}).filter(([k]) => !k.startsWith(prefix))) }));
}
// Fin del contexto: solo memoria (lo guardado caduca por sí mismo con el contexto).
export function resetViews() { stopSettle(); mem.clear(); active = null; clearTimeout(timer); timer = null; }
