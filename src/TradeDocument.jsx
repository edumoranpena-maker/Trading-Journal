// Documento de un trade. No sabe de dónde viene: cada origen le pasa título, cierre, acciones y contenido.
import { useState } from "react";
import { appBarsHeight } from "../SessionShell";
import { useOverlay } from "../../lib/overlays";
import MenuIcon from "../MenuIcon";

export const DOC_TABS = [["data","Detalles"],["thread","Thread"],["checklist","Checklist"],["comments","Observaciones"]];

// `children` son los paneles de las pestañas (cada origen decide cuáles conserva montados); `placeholder` muestra el aviso
// de «próxima fase» cuando la pestaña activa aún no tiene contenido. El scroll lo gestiona quien lo aloja (lib/viewScroll).
export default function TradeDocument({ G, lang, title, tab, onTab, onClose, menu = [], notice, placeholder, children }) {
  const L = (es, en) => lang === "en" ? en : es;
  const current = DOC_TABS.some(([id]) => id === tab) ? tab : "data";
  const [menuOpen, setMenuOpen] = useState(false);
  useOverlay(menuOpen, () => setMenuOpen(false));
  const bare = { background:"none", border:"none", cursor:"pointer", color:G.textSec, fontFamily:G.fontUI, padding:"6px 8px" };

  return <div style={{ minHeight:"60vh" }}>
    <div style={{ position:"sticky", top:appBarsHeight(), zIndex:30, background:G.bg }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, padding:"4px 0 6px", position:"relative" }}>
        <button type="button" onClick={onClose} aria-label={L("Volver","Back")} style={{ ...bare, fontSize:18, paddingLeft:0 }}>←</button>
        <h1 style={{ flex:1, minWidth:0, fontSize:14, fontWeight:500, fontFamily:G.fontUI, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{title}</h1>
        {menu.length > 0 && <button type="button" aria-label={L("Más opciones","More options")} onClick={() => setMenuOpen(o => !o)} style={{ ...bare, fontSize:18, paddingRight:0 }}>⋯</button>}
        {menuOpen && <>
          <div onClick={() => setMenuOpen(false)} style={{ position:"fixed", inset:0, zIndex:40 }}/>
          <div role="menu" style={{ position:"absolute", right:0, top:"100%", zIndex:41, minWidth:160, background:G.surface, border:`1px solid ${G.border}`, borderRadius:12, padding:6 }}>
            {menu.map(m => <button key={m.label} role="menuitem" type="button" onClick={() => { setMenuOpen(false); m.onClick(); }}
              style={{ ...bare, display:"flex", alignItems:"center", gap:10, width:"100%", textAlign:"left", padding:"9px 12px", fontSize:13, color:m.danger ? G.red : G.textPrimary }}>{m.icon && <MenuIcon name={m.icon}/>}{m.label}</button>)}
          </div>
        </>}
      </div>
      <nav aria-label={L("Pestañas del documento","Document tabs")} style={{ display:"flex", borderBottom:`1px solid ${G.border}` }}>
        {DOC_TABS.map(([id, label]) => <button key={id} type="button" onClick={() => onTab(id)} aria-current={current === id ? "page" : undefined}
          style={{ ...bare, flex:"1 1 auto", whiteSpace:"nowrap", padding:"10px 2px", fontSize:13, fontWeight:current === id ? 600 : 400, color:current === id ? G.textPrimary : G.textMuted,
            borderBottom:`2px solid ${current === id ? G.textPrimary : "transparent"}`, marginBottom:-1 }}>{label}</button>)}
      </nav>
    </div>
    {notice && <p role="status" style={{ fontSize:11, color:G.textSec, padding:"8px 0" }}>{notice}</p>}
    {children}
    {placeholder && <p style={{ fontSize:12, color:G.textMuted, padding:"20px 0" }}>{DOC_TABS.find(([id]) => id === current)[1]}: {L("disponible en una próxima fase.","coming in a later phase.")}</p>}
  </div>;
}
