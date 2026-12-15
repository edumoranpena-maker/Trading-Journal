// Confirmaciones propias: reemplazan a window.confirm. `await confirmAction({...})` devuelve true/false.
import { useSyncExternalStore, useEffect } from "react";
import { createPortal } from "react-dom";
import { useOverlay } from "./overlays";

let current = null;
const listeners = new Set(), emit = () => listeners.forEach(f => f());
const subscribe = f => { listeners.add(f); return () => listeners.delete(f); };

export function confirmAction({ title, message, confirmLabel, cancelLabel, danger = true }) {
  return new Promise(res => {
    // Pequeña espera: deja que el menú o formulario de origen termine de cerrarse en el historial.
    setTimeout(() => {
      current?.settle(false);
      const settle = v => { if (!current || current.settle !== settle) return; current = null; emit(); setTimeout(() => res(v), 80); };
      current = { title, message, confirmLabel, cancelLabel, danger, settle };
      emit();
    }, 30);
  });
}

export function ConfirmHost({ G, lang }) {
  const req = useSyncExternalStore(subscribe, () => current);
  useOverlay(!!req, () => req?.settle(false));   // Atrás cancela
  useEffect(() => {
    if (!req) return;
    const key = e => { if (e.key === "Escape") { e.stopPropagation(); req.settle(false); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [req]);
  if (!req) return null;
  const en = lang === "en", button = { flex:1, borderRadius:8, padding:"10px 6px", cursor:"pointer", fontSize:12, fontFamily:G.fontDisplay, fontWeight:500 };
  return createPortal(
    <div data-composer onClick={e => e.target === e.currentTarget && req.settle(false)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:10000, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div role="alertdialog" aria-modal="true" aria-label={req.title || req.message} style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, padding:"24px 22px 20px", maxWidth:360, width:"100%", textAlign:"center", fontFamily:G.fontUI }}>
        {req.title && <p style={{ fontSize:14, fontWeight:500, color:G.textPrimary, margin:"0 0 6px" }}>{req.title}</p>}
        <p style={{ fontSize:req.title ? 12 : 14, color:req.title ? G.textSec : G.textPrimary, lineHeight:1.5, margin:"0 0 20px" }}>{req.message}</p>
        <div style={{ display:"flex", gap:10 }}>
          <button type="button" autoFocus onClick={() => req.settle(false)} style={{ ...button, background:"none", border:`1px solid ${G.border}`, color:G.textPrimary }}>{req.cancelLabel || (en ? "Cancel" : "Cancelar")}</button>
          <button type="button" onClick={() => req.settle(true)} style={{ ...button, border:"none", background:req.danger ? G.red : G.accent, color:req.danger ? "#fff" : G.bg }}>{req.confirmLabel || (en ? "Confirm" : "Confirmar")}</button>
        </div>
      </div>
    </div>, document.body);
}
