// Comportamiento común de los composers del Thread: foco en móvil y Atrás y toque fuera como en un modal.
import { useState, useEffect, useRef } from "react";
import { createPortal, flushSync } from "react-dom";
import { useOverlay } from "../../lib/overlays";
import { appBarsHeight } from "../SessionShell";

// Solo en táctil: enfoca sin saltos y, cuando sale el teclado, desplaza lo justo si tapa el campo.
function focusField(el) {
  if (!el || window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  el.focus({ preventScroll:true });
  el.setSelectionRange(el.value.length, el.value.length);
  const vv = window.visualViewport;
  const reveal = () => {
    if (document.activeElement !== el) return;
    const r = el.getBoundingClientRect(), bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    if (r.bottom > bottom) window.scrollBy(0, r.bottom - bottom + 8);
    else if (r.bottom < appBarsHeight()) el.scrollIntoView({ block:"nearest" });
  };
  vv?.addEventListener("resize", reveal, { once:true });
  setTimeout(() => vv?.removeEventListener("resize", reveal), 1000);
}

// Monta el composer y lo enfoca dentro del mismo toque: fuera del gesto el móvil puede no mostrar el teclado.
export function openAndFocus(open, ref) {
  flushSync(open);
  focusField(ref.current);
}

// Para un composer al final de la página (nuevo update): no queda recorrido para subirlo sobre el teclado.
// Mientras el teclado está abierto reserva ese espacio y deja el campo y sus botones a la vista.
export function useAboveKeyboard(active, inputRef, actionsRef) {
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv || window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const full = Math.max(window.innerHeight, vv.height);    // altura sin teclado
    let timer;
    const measure = () => {                                  // espera a que el teclado termine de salir
      clearTimeout(timer);
      timer = setTimeout(() => { const keyboard = full - vv.height; setRoom(keyboard > 120 ? Math.round(keyboard) : 0); }, 120);
    };
    vv.addEventListener("resize", measure);
    return () => { clearTimeout(timer); vv.removeEventListener("resize", measure); };
  }, [active]);
  useEffect(() => {
    const vv = window.visualViewport, input = inputRef.current;
    if (!room || document.activeElement !== input) return;
    const tabs = document.querySelector('nav[aria-label="Pestañas del documento"], nav[aria-label="Document tabs"]');
    const top = (tabs ? tabs.getBoundingClientRect().bottom : appBarsHeight()) + 8;   // bajo las cabeceras fijas
    const inputTop = input.getBoundingClientRect().top;
    const delta = Math.min(actionsRef.current.getBoundingClientRect().bottom + 10 - (vv.offsetTop + vv.height), inputTop - top);
    if (delta > 0 || inputTop < top) window.scrollBy(0, delta);
  }, [room]);
  return room;
}

// Registra el composer abierto como capa. Devuelve el diálogo de confirmación (o null).
//   dirty: hay contenido sin guardar · busy: se está enviando · onDiscard: cierra y descarta
export function useComposerBack({ isOpen, dirty, busy, onDiscard, inputRef, rootRef, G, lang }) {
  const [asking, setAsking] = useState(false);
  const keep = () => setAsking(false);
  // Devuelve false si el composer debe seguir abierto.
  const dismiss = () => {
    if (busy) return false;                                  // el envío sigue su curso
    if (dirty) { inputRef.current?.blur(); setAsking(true); return false; }
    onDiscard();
  };
  const isTop = useOverlay(isOpen, () => {
    if (asking) { keep(); return false; }                    // Atrás sobre la confirmación = seguir escribiendo
    return dismiss();
  });
  // Toque o clic fuera: igual que Atrás. El toque no llega a lo que hay debajo, como en el fondo de un modal.
  const outside = useRef(dismiss);
  outside.current = dismiss;
  useEffect(() => {
    if (!isOpen || asking) return;
    const inside = t => rootRef.current?.contains(t) || (t instanceof Element && t.closest("[data-composer]"));
    let startedInside = false;                               // seleccionar texto y soltar fuera no cuenta
    const down = e => { startedInside = !!inside(e.target); };
    const click = e => {
      const skip = startedInside || inside(e.target) || !isTop();   // con un menú o visor encima, no intervenir
      startedInside = false;
      if (skip) return;
      e.preventDefault(); e.stopPropagation(); outside.current();
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("click", click, true);
    return () => { document.removeEventListener("pointerdown", down, true); document.removeEventListener("click", click, true); };
  }, [isOpen, asking]);
  if (!isOpen || !asking) return null;
  const L = (es, en) => lang === "en" ? en : es;
  const button = { flex:1, borderRadius:8, padding:"10px 6px", cursor:"pointer", fontSize:12, fontFamily:G.fontDisplay, fontWeight:500 };
  return createPortal(
    <div data-composer onClick={e => e.target === e.currentTarget && keep()} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:9900, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div role="alertdialog" aria-modal="true" aria-label={L("Descartar cambios", "Discard changes")} onKeyDown={e => e.key === "Escape" && keep()}
        style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, padding:"24px 22px 20px", maxWidth:360, width:"100%", textAlign:"center", fontFamily:G.fontUI }}>
        <p style={{ fontSize:14, fontWeight:500, color:G.textPrimary, marginBottom:6 }}>{L("¿Descartar el contenido no guardado?", "Discard unsaved content?")}</p>
        <p style={{ fontSize:12, color:G.textSec, lineHeight:1.5, marginBottom:20 }}>{L("Si cancelas, se perderá lo que no hayas guardado.", "If you cancel, unsaved content will be lost.")}</p>
        <div style={{ display:"flex", gap:10 }}>
          <button type="button" onClick={() => { setAsking(false); onDiscard(); }} style={{ ...button, background:"none", border:`1px solid ${G.border}`, color:G.red }}>{L("Cancelar", "Cancel")}</button>
          <button type="button" autoFocus onClick={() => openAndFocus(keep, inputRef)} style={{ ...button, background:G.accent, border:"none", color:G.bg }}>{L("Seguir escribiendo", "Keep writing")}</button>
        </div>
      </div>
    </div>, document.body);
}
