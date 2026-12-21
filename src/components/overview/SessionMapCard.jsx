import { useState } from "react";
import { SESSIONS, normalizeSession } from "../../lib/sessions";
import { LAND, MAP_W, MAP_H, project } from "./worldMap";
import SessionLegend from "./SessionLegend";

/**
 * Tarjeta «Por Sesión»: chips (All / Tokyo / London / New York / Sydney) + mapa SVG con hubs + leyenda sincronizada.
 * @typedef {Object} SessionMapCardProps
 * @property {object} G  @property {(k:string)=>string} T
 * @property {Array<{id:string, sesion:string, ejecutado:boolean, pair:string, date:string, hora?:string, pnl:number, rr:number}>} trades trades del periodo/cuenta activos
 * @property {"R"|"USD"} unit unidad global
 * @property {import("react").ReactNode} header
 * @property {(t:object)=>string} getResult
 * @property {(sessionId:string|null)=>void} onViewAll  navega a /trades con el filtro de sesión (null = sin filtro)
 */
const BLUE = "rgba(79,142,245,";

/** @param {SessionMapCardProps} p */
export default function SessionMapCard({ G, T, trades, unit, header, getResult, fmtR, fmtMoney, color, onViewAll }) {
  const [sel, setSel] = useState(null);   // null = All
  const exec = trades.filter(t => t.ejecutado);
  const inSession = id => id ? exec.filter(t => normalizeSession(t.sesion) === id) : exec;
  const list = inSession(sel);
  const w = list.filter(t => getResult(t) === "Win").length, l = list.filter(t => getResult(t) === "Loss").length;
  const stats = { net:list.reduce((s, t) => s + t.pnl, 0), netR:list.reduce((s, t) => s + t.rr, 0), wr:w + l ? String(Math.round(w / (w + l) * 100)) : "—" };
  const chips = [null, ...SESSIONS.map(s => s.id)];

  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, minWidth:0 }}>
      {header}
      <div className="no-sb" role="tablist" style={{ display:"flex", gap:6, overflowX:"auto", marginBottom:10 }}>
        {chips.map(id => { const on = sel === id; return (
          <button key={id || "all"} type="button" role="tab" aria-selected={on} onClick={() => setSel(id)}
            style={{ flex:"0 0 auto", height:28, padding:"0 12px", borderRadius:20, cursor:"pointer", fontSize:11, fontFamily:G.fontUI, fontWeight:on ? 600 : 500, whiteSpace:"nowrap",
              background:on ? `${BLUE}0.14)` : "transparent", color:on ? G.blue : G.textSec, border:`1px solid ${on ? `${BLUE}0.40)` : G.border}` }}>{id || "All"}</button>
        ); })}
      </div>

      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label={T("Mapa de sesiones")} style={{ width:"100%", height:"auto", display:"block" }}>
        <g fill={G.surfaceAlt} stroke={G.borderHov} strokeWidth="0.6" strokeLinejoin="round" opacity="0.9">{LAND.map((d, i) => <path key={i} d={d}/>)}</g>
        {SESSIONS.map(s => {
          const [x, y] = project(s.hub), on = sel === s.id || sel === null, strong = sel === s.id;
          return (
            <g key={s.id} onClick={() => setSel(sel === s.id ? null : s.id)} style={{ cursor:"pointer" }}>
              <circle cx={x} cy={y} r={strong ? 24 : 18} fill={`${BLUE}${strong ? 0.16 : on ? 0.07 : 0.03})`}/>
              {strong && [0, 1].map(k => (
                <circle key={k} cx={x} cy={y} r="4" fill="none" stroke="#4f8ef5" strokeWidth="1">
                  <animate attributeName="r" values="4;20" dur="2s" begin={`${k}s`} repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.7;0" dur="2s" begin={`${k}s`} repeatCount="indefinite"/>
                </circle>
              ))}
              <circle cx={x} cy={y} r={strong ? 3.6 : 2.6} fill={strong ? "#4f8ef5" : on ? G.blue : G.textMuted}/>
              <text x={x} y={y + (s.id === "Sydney" ? -8 : 11)} textAnchor="middle" fontSize="7" fill={strong ? G.blue : G.textSec} style={{ fontFamily:G.fontUI, pointerEvents:"none" }}>{s.id}</text>
            </g>
          );
        })}
      </svg>

      <SessionLegend G={G} T={T} sessionId={sel} trades={list} stats={stats} unit={unit} fmtR={fmtR} fmtMoney={fmtMoney} color={color} onViewAll={() => onViewAll(sel)}/>
    </div>
  );
}
