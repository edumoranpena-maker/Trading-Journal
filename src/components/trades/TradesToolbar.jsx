import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { useOverlay } from "../../lib/overlays";

const FILTERS = [["pair","Activo"],["sesion","Sesión"],["setup","Setup"],["estado_mental","Mental"]];
const H = 36;   // altura uniforme de input y chips

// Chip selector. El menú va en un portal con posición fija para que el scroll horizontal de la fila no lo recorte.
function FilterChip({ label, value, options, onChange, G, Icon }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btn = useRef(null), menu = useRef(null);
  const close = () => setOpen(false);
  useOverlay(open, close);
  useEffect(() => {
    if (!open) return;
    const k = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", k);
    window.addEventListener("resize", close);
    return () => { document.removeEventListener("keydown", k); window.removeEventListener("resize", close); };
  }, [open]);
  useLayoutEffect(() => {   // abre bajo el chip y lo mantiene dentro de la pantalla
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect(), w = menu.current?.offsetWidth || 180;
    setPos({ top:r.bottom + 6, left:Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) });
  }, [open]);

  const active = !!value;
  const accent = active;
  return (
    <>
      <div style={{ display:"flex", alignItems:"center", flex:"0 0 auto", maxWidth:130, height:H, borderRadius:20, border:`1px solid ${accent ? `${G.accent}55` : G.border}`, background:accent ? G.accentDim : "transparent", color:accent ? G.accent : G.textSec, fontFamily:G.fontUI, fontSize:11 }}>
        <button ref={btn} type="button" onClick={() => setOpen(o => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={label}
          style={{ display:"flex", alignItems:"center", gap:5, minWidth:0, flex:1, height:"100%", padding:active ? "0 4px 0 12px" : "0 12px", background:"none", border:"none", color:"inherit", font:"inherit", cursor:"pointer" }}>
          <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{value || label}</span>
          <span style={{ display:"flex", flexShrink:0, transform:open ? "rotate(180deg)" : "none", transition:"transform 0.15s" }}><Icon name="chevD" size={12}/></span>
        </button>
        {active && (
          <button type="button" onClick={() => onChange("")} aria-label={`Quitar filtro ${label}`}
            style={{ display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, width:26, height:"100%", background:"none", border:"none", color:"inherit", cursor:"pointer" }}><Icon name="close" size={12}/></button>
        )}
      </div>
      {open && createPortal(
        <div onClick={close} style={{ position:"fixed", inset:0, zIndex:210 }}>
          <div ref={menu} role="listbox" className="menu-pop" onClick={e => e.stopPropagation()}
            style={{ position:"fixed", top:pos?.top ?? -999, left:pos?.left ?? 0, minWidth:180, maxWidth:"calc(100vw - 16px)", maxHeight:280, overflowY:"auto", background:G.surfaceAlt, border:`1px solid ${G.borderHov}`, borderRadius:16, padding:5, boxShadow:"0 18px 50px rgba(0,0,0,0.6)", visibility:pos ? "visible" : "hidden" }}>
            {active && <MenuItem G={G} onClick={() => { onChange(""); close(); }} muted>Quitar filtro</MenuItem>}
            {!options.length && <div style={{ padding:"9px 10px", fontSize:12, color:G.textMuted }}>Sin opciones</div>}
            {options.map(o => (
              <MenuItem key={o} G={G} sel={o === value} onClick={() => { onChange(o); close(); }}>
                <span style={{ flex:1 }}>{o}</span>{o === value && <Icon name="check" size={13}/>}
              </MenuItem>
            ))}
          </div>
        </div>, document.body)}
    </>
  );
}

function MenuItem({ G, sel, muted, onClick, children }) {
  return (
    <button type="button" role="option" aria-selected={!!sel} onClick={onClick}
      onMouseEnter={e => { if (!sel) e.currentTarget.style.background = G.surfaceHov; }}
      onMouseLeave={e => { if (!sel) e.currentTarget.style.background = "transparent"; }}
      style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"9px 10px", borderRadius:11, border:"none", background:sel ? G.amberDim : "transparent", color:sel ? G.amber : muted ? G.textMuted : G.textSec, cursor:"pointer", fontSize:12, fontFamily:G.fontUI, fontWeight:sel ? 600 : 500, whiteSpace:"nowrap", textAlign:"left" }}>
      {children}
    </button>
  );
}

// Búsqueda + chips de filtro en una sola línea con scroll horizontal. Solo afecta a la tabla.
export default function TradesToolbar({ trades, G, Icon, preset, onClearPreset, children }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState({});
  const norm = v => String(v || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const needle = norm(q.trim());
  const anyActive = !!preset || FILTERS.some(([k]) => sel[k]);
  const shown = trades.filter(t =>
    (!preset || preset.match(t)) &&
    FILTERS.every(([k]) => !sel[k] || t[k] === sel[k]) &&
    (!needle || FILTERS.some(([k]) => norm(t[k]).includes(needle))));

  return (
    <>
      <div className="tabs-scroll" style={{ alignItems:"center", gap:8, marginBottom:12, minWidth:0 }}>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar..." aria-label="Buscar trades"
          style={{ flex:"1 0 150px", maxWidth:260, minWidth:150, height:H, background:G.bg, color:G.textPrimary, border:`1px solid ${G.border}`, borderRadius:20, padding:"0 13px", fontSize:11, outline:"none", fontFamily:G.fontUI }}/>
        {preset && (
          <div style={{ display:"flex", alignItems:"center", flex:"0 0 auto", height:H, borderRadius:20, border:`1px solid ${G.accent}55`, background:G.accentDim, color:G.accent, fontFamily:G.fontUI, fontSize:11, paddingLeft:12 }}>
            <span style={{ whiteSpace:"nowrap" }}>{preset.label}</span>
            <button type="button" onClick={onClearPreset} aria-label="Quitar filtro" style={{ display:"flex", alignItems:"center", justifyContent:"center", width:26, height:"100%", background:"none", border:"none", color:"inherit", cursor:"pointer" }}><Icon name="close" size={12}/></button>
          </div>
        )}
        {FILTERS.map(([k, label]) => (
          <FilterChip key={k} label={label} value={sel[k] || ""} G={G} Icon={Icon}
            options={[...new Set([...trades.map(t => t[k]), sel[k]].filter(Boolean))].sort()}
            onChange={v => setSel(s => ({ ...s, [k]:v }))}/>
        ))}
        {anyActive && (
          <button type="button" onClick={() => { setSel({}); onClearPreset?.(); }}
            style={{ flex:"0 0 auto", height:H, padding:"0 8px", background:"none", border:"none", color:G.textSec, cursor:"pointer", fontSize:11, fontFamily:G.fontUI, whiteSpace:"nowrap" }}>Limpiar</button>
        )}
      </div>
      {children(shown)}
    </>
  );
}
