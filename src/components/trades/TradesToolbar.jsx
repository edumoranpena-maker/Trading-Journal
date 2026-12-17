import { useState } from "react";

const FILTERS = [["pair","Activo"],["sesion","Sesión"],["setup","Setup"],["estado_mental","Mental"]];

// Búsqueda + chips de filtro. Solo afecta a la tabla: recibe los trades y entrega los filtrados.
export default function TradesToolbar({ trades, G, children }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState({});
  const norm = v => String(v || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const needle = norm(q.trim());
  const shown = trades.filter(t =>
    FILTERS.every(([k]) => !sel[k] || t[k] === sel[k]) &&
    (!needle || FILTERS.some(([k]) => norm(t[k]).includes(needle))));
  const base = { borderRadius:20, border:`1px solid ${G.border}`, fontSize:11, outline:"none", fontFamily:G.fontUI };

  return (
    <>
      <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:12 }}>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar..." aria-label="Buscar trades"
          style={{ ...base, background:G.bg, color:G.textPrimary, padding:"8px 13px", flex:"1 1 180px", minWidth:0 }}/>
        {FILTERS.map(([k, label]) => {
          const opts = [...new Set([...trades.map(t => t[k]), sel[k]].filter(Boolean))].sort();
          return (
            <select key={k} className="pill" aria-label={label} value={sel[k] || ""} onChange={e => setSel(s => ({ ...s, [k]:e.target.value }))}
              style={{ ...base, appearance:"none", WebkitAppearance:"none", padding:"7px 13px", cursor:"pointer", textAlign:"center", maxWidth:150,
                background:sel[k] ? G.accentDim : "transparent", color:sel[k] ? G.accent : G.textSec, borderColor:sel[k] ? `${G.accent}55` : G.border }}>
              <option value="" style={{ background:G.surfaceAlt, color:G.textPrimary }}>{label}</option>
              {opts.map(o => <option key={o} value={o} style={{ background:G.surfaceAlt, color:G.textPrimary }}>{o}</option>)}
            </select>
          );
        })}
      </div>
      {children(shown)}
    </>
  );
}
