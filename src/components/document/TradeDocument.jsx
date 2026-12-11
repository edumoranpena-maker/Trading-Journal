// Documento de un trade. No sabe de dónde viene: cada origen le pasa título, cierre y contenido.
import { useEffect } from "react";
import { appBarsHeight } from "../SessionShell";

export const DOC_TABS = [["data","Datos"],["thread","Thread"],["checklist","Checklist"],["comments","Comentarios"]];

export default function TradeDocument({ G, lang, title, tab, onTab, onClose, onEdit, children }) {
  const L = (es, en) => lang === "en" ? en : es;
  const current = DOC_TABS.some(([id]) => id === tab) ? tab : "data";
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const subtle = { background:"none", border:"none", cursor:"pointer", color:G.textSec, fontFamily:G.fontUI, fontSize:12, padding:"6px 4px" };

  return <div style={{ minHeight:"60vh" }}>
    <div style={{ position:"sticky", top:appBarsHeight(), zIndex:30, background:G.bg, padding:"4px 0 8px" }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
        <button type="button" onClick={onClose} aria-label={L("Volver","Back")} style={{ ...subtle, fontSize:16 }}>←</button>
        <h1 style={{ flex:1, minWidth:0, fontSize:14, fontWeight:500, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{title}</h1>
        {onEdit && <button type="button" onClick={onEdit} style={{ ...subtle, border:`1px solid ${G.border}`, borderRadius:7, padding:"7px 14px" }}>{L("Editar","Edit")}</button>}
      </div>
      <nav className="tabs-scroll" aria-label={L("Pestañas del documento","Document tabs")} style={{ gap:4 }}>
        {DOC_TABS.map(([id, label]) => <button key={id} type="button" onClick={() => onTab(id)} aria-current={current === id ? "page" : undefined}
          style={{ border:"none", borderRadius:999, padding:"8px 16px", cursor:"pointer", fontSize:13, background:current === id ? G.surfaceHov : G.surface, color:current === id ? G.textPrimary : G.textMuted }}>{label}</button>)}
      </nav>
    </div>
    {children || <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:24, padding:20, fontSize:12, color:G.textMuted }}>
      {DOC_TABS.find(([id]) => id === current)[1]}: {L("disponible en una próxima fase.","coming in a later phase.")}</div>}
  </div>;
}
