import { SESSIONS, rangeLabel, overlapOf } from "../../lib/sessions";

/**
 * Leyenda de la sesión elegida (azul): cabecera en una línea, grilla de 2 columnas con sus trades y pie con «Ver todos →».
 * @typedef {{ id:string, pair:string, date:string, hora?:string, pnl:number, rr:number }} LegendTrade
 * @typedef {Object} SessionLegendProps
 * @property {object} G
 * @property {(k:string)=>string} T
 * @property {string|null} sessionId  null = «All»
 * @property {LegendTrade[]} trades trades de la sesión (ya filtrados por periodo/cuenta)
 * @property {{ net:number, netR:number, wr:string }} stats
 * @property {"R"|"USD"} unit
 * @property {number} [maxVisible]  máximo de celdas que caben en el alto fijo (por defecto 8 = 4 filas)
 * @property {()=>void} onViewAll
 */
const BLUE = "rgba(79,142,245,", num = { fontVariantNumeric:"tabular-nums" };
const ROWS = 4, ROW_H = 34, GAP = 6;

/** @param {SessionLegendProps} p */
export default function SessionLegend({ G, T, sessionId, trades, stats, unit, maxVisible = ROWS * 2, fmtR, fmtMoney, color, onViewAll }) {
  const name = sessionId ? `${sessionId} Session` : T("All Sessions");
  // Los N más recientes que caben, mostrados en orden cronológico (antiguo → reciente), sin fecha en cada celda.
  const sorted = [...trades].sort((a, b) => a.date.localeCompare(b.date) || (a.hora || "").localeCompare(b.hora || ""));
  const visible = sorted.slice(Math.max(0, sorted.length - maxVisible));
  const ov = sessionId ? overlapOf(sessionId) : null;
  const when = sessionId ? `${rangeLabel(sessionId)}${ov ? ` · Overlap: ${ov.id} (${ov.h}h)` : ""}` : T("24h · 4 sesiones");
  const val = t => unit === "R" ? fmtR(t.rr) : fmtMoney(t.pnl);
  return (
    <div style={{ marginTop:12, background:`${BLUE}0.07)`, border:`1px solid ${BLUE}0.30)`, borderRadius:14, padding:12, minWidth:0 }}>
      <div style={{ fontSize:11, fontWeight:600, fontFamily:G.fontDisplay, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", ...num }}>
        {name} <span style={{ color:G.textMuted }}>•</span> <span style={{ color:trades.length ? color(unit === "R" ? stats.netR : stats.net) : G.textMuted }}>{trades.length ? (unit === "R" ? fmtR(stats.netR) : fmtMoney(stats.net)) : "—"}</span>
        <span style={{ color:G.textMuted }}> • </span>{trades.length} {T("trades")}<span style={{ color:G.textMuted }}> • </span>{stats.wr === "—" ? "—" : `${stats.wr}%`} WR
      </div>
      {trades.length > 0 && trades.length < 5 && <div style={{ fontSize:9, color:G.textMuted, marginTop:3 }}>{T("Muestra baja: menos de 5 trades")}</div>}
      <div style={{ marginTop:10, minHeight:ROWS * ROW_H + (ROWS - 1) * GAP }}>
        {!trades.length
          ? <div style={{ height:ROWS * ROW_H + (ROWS - 1) * GAP, display:"flex", alignItems:"center", justifyContent:"center", textAlign:"center", color:G.textMuted, fontSize:11, padding:"0 12px" }}>{sessionId ? `${T("Sin trades de")} ${sessionId} ${T("en este periodo")}` : T("Sin trades en este periodo")}</div>
          : <div style={{ display:"grid", gridTemplateColumns:"repeat(2, minmax(0, 1fr))", gap:GAP }}>
              {visible.map(t => (
                <div key={t.id} style={{ height:ROW_H, display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, background:G.surface, border:`1px solid ${G.border}`, borderRadius:9, padding:"0 9px", minWidth:0 }}>
                  <span style={{ fontSize:11, fontWeight:500, fontFamily:G.fontDisplay, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{t.pair}</span>
                  <span style={{ fontSize:11, fontWeight:600, color:color(t.rr), whiteSpace:"nowrap", ...num }}>{val(t)}</span>
                </div>
              ))}
            </div>}
      </div>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:"4px 10px", flexWrap:"wrap", marginTop:10 }}>
        <button type="button" onClick={onViewAll} style={{ background:"none", border:"none", padding:0, cursor:"pointer", color:G.blue, fontSize:11, fontWeight:600, fontFamily:G.fontUI }}>{T("Ver todos")} →</button>
        <span style={{ fontSize:10, color:G.textSec, ...num }}>{when}</span>
      </div>
    </div>
  );
}
