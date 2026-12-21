import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useOverlay } from "../../lib/overlays";

// Modal con los trades de un día del calendario. `ui` trae tokens y helpers de App.
export default function DayModal({ date, title, trades, onClose, onAdd, onOpenTrade, ui }) {
  const { G, Icon, money, fmtR, color, market } = ui;
  useOverlay(true, onClose);   // Atrás también cierra el modal
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    // Bloquea el scroll del fondo y lo devuelve tal cual al cerrar.
    const html = document.documentElement, body = document.body;
    const prev = { h:html.style.overflow, b:body.style.overflow };
    html.style.overflow = "hidden"; body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); html.style.overflow = prev.h; body.style.overflow = prev.b; };
  }, [onClose]);

  const list = [...trades].sort((a, b) => (a.hora || "").localeCompare(b.hora || ""));
  const exec = list.filter(t => t.ejecutado);   // mismo criterio que el calendario
  const pnl = exec.reduce((s, t) => s + t.pnl, 0);
  const rr = exec.reduce((s, t) => s + (Number(t.rr) || 0), 0);

  // Portal al body: un ancestro con transform (animación fade-up de la pestaña) rompería el position:fixed.
  return createPortal(
    <div className="scrim" onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div role="dialog" aria-modal="true" aria-label={title}
        style={{ background:G.surfaceAlt, border:`1px solid ${G.borderHov}`, borderRadius:20, width:"100%", maxWidth:440, maxHeight:"85dvh", display:"flex", flexDirection:"column", boxShadow:"0 20px 60px rgba(0,0,0,0.6)" }}>
        <div style={{ display:"flex", justifyContent:"space-between", gap:12, padding:"18px 18px 14px", borderBottom:`1px solid ${G.borderHov}` }}>
          <div>
            <div style={{ fontSize:14, fontWeight:500, color:G.textPrimary, fontFamily:G.fontDisplay, marginBottom:4 }}>{title}</div>
            {list.length > 0 && (
              <div style={{ fontSize:11, color:G.textSec }}>
                {list.length} trade{list.length > 1 ? "s" : ""} · Net: <span style={{ color:color(rr) }}>{money(pnl)} · {fmtR(rr)}</span>
              </div>
            )}
          </div>
          <button onClick={onClose} aria-label="Cerrar" style={{ background:"none", border:"none", color:G.textSec, cursor:"pointer", alignSelf:"flex-start", padding:4 }}><Icon name="close" size={16}/></button>
        </div>

        <div style={{ overflowY:"auto", overscrollBehavior:"contain", padding:"14px 18px", display:"flex", flexDirection:"column", gap:8, minHeight:0 }}>
          {!list.length && <div style={{ textAlign:"center", padding:"18px 0", color:G.textMuted, fontSize:12 }}>Sin trades este día.</div>}
          {list.map(t => (
            <button key={t.id} type="button" className="pill" onClick={() => onOpenTrade?.(t)}
              style={{ flexShrink:0, display:"flex", alignItems:"center", gap:12, width:"100%", textAlign:"left", background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, padding:"11px 12px", cursor:"pointer", color:G.textPrimary, fontFamily:G.fontUI }}>
              <span style={{ flex:1, minWidth:0 }}>
                <span style={{ display:"block", fontSize:13, fontWeight:500 }}>{t.pair}</span>
                <span style={{ display:"block", fontSize:10, color:G.textSec, marginTop:3, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                  {[t.hora?.slice(0, 5), t.sesion, t.setup].filter(Boolean).join(" • ") || market(t)}
                </span>
              </span>
              <span style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
                {!t.ejecutado && (t.ejecucion === "no_entry"
                  ? <span style={{ fontSize:9, fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:G.textMuted, border:`1px solid ${G.border}`, borderRadius:6, padding:"3px 7px" }}>No entry</span>
                  : <span style={{ fontSize:9, fontWeight:800, letterSpacing:"0.12em", textTransform:"uppercase", color:"#fff", fontFamily:G.fontDisplay, background:`linear-gradient(135deg, ${G.red}, ${G.red}bb)`, border:`1px solid ${G.red}`, borderRadius:6, padding:"3px 7px", boxShadow:`0 0 12px ${G.red}66, inset 0 1px 0 rgba(255,255,255,0.25)`, transform:"skewX(-8deg)" }}>Missed</span>)}
                {t.ejecucion !== "no_entry" && (
                  <span style={{ textAlign:"right", whiteSpace:"nowrap", color:color(t.rr), ...(t.ejecutado ? {} : { textDecoration:"line-through", opacity:0.6 }) }}>
                    <span style={{ display:"block", fontSize:13, fontWeight:500 }}>{money(t.pnl)}</span>
                    <span style={{ display:"block", fontSize:10, marginTop:3 }}>{fmtR(t.rr)}</span>
                  </span>
                )}
              </span>
              <span style={{ color:G.textMuted }}><Icon name="chevR" size={14}/></span>
            </button>
          ))}
        </div>

        <div style={{ padding:"0 18px 18px" }}>
          <button onClick={() => onAdd(date)}
            style={{ background:G.blueDim, color:G.blue, border:`1px solid ${G.blue}55`, borderRadius:8, padding:"9px 18px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 }}>+ Agregar Trade</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
