import { useState } from "react";
import { SESSIONS, normalizeSession, overlapOf } from "../../lib/sessions";
import { DOTS_PATH, DOT_STEP, MAP_W, MAP_H, project } from "./worldMap";
import SessionLegend from "./SessionLegend";

/**
 * Tarjeta «Por Sesión»: chips (All / Tokyo / London / New York / Sydney) + mapa SVG con hubs + leyenda sincronizada.
 * @typedef {Object} SessionMapCardProps
 * @property {object} G  @property {(k:string)=>string} T
 * @property {Array<{id:string, sesion:string, ejecutado:boolean, pair:string, date:string, hora?:string, pnl:number, rr:number}>} trades trades del periodo/cuenta activos
 * @property {"R"|"USD"} unit unidad global  @property {(u:"R"|"USD")=>void} [onUnit] cambia la unidad global (switch del título)
 * @property {import("react").ReactNode} header
 * @property {(t:object)=>string} getResult
 * @property {(sessionId:string|null)=>void} onViewAll  navega a /trades con el filtro de sesión (null = sin filtro)
 */
const BLUE = "rgba(79,142,245,";
const TAG = { Tokyo:"Tokyo (TYO)", London:"London (LDN)", "New York":"New York (NY)", Sydney:"Sydney (SYD)" };

/** @param {SessionMapCardProps} p */
export default function SessionMapCard({ G, T, trades, unit, onUnit, header, getResult, fmtR, fmtMoney, color, onViewAll }) {
  const [sel, setSel] = useState(null);   // null = All
  const exec = trades.filter(t => t.ejecutado);
  const inSession = id => id ? exec.filter(t => normalizeSession(t.sesion) === id) : exec;
  const list = inSession(sel);
  const w = list.filter(t => getResult(t) === "Win").length, l = list.filter(t => getResult(t) === "Loss").length;
  const stats = { net:list.reduce((s, t) => s + t.pnl, 0), netR:list.reduce((s, t) => s + t.rr, 0), wr:w + l ? String(Math.round(w / (w + l) * 100)) : "—" };
  const chips = [null, ...SESSIONS.map(s => s.id)];

  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, minWidth:0 }}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:10 }}>
        {header}
        {onUnit && (
          <div role="group" aria-label="R / USD" style={{ display:"flex", flexShrink:0, background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:12, padding:2, gap:2 }}>
            {["R", "USD"].map(u => (
              <button key={u} type="button" aria-pressed={unit === u} onClick={() => onUnit(u)}
                style={{ padding:"3px 10px", borderRadius:9, border:"none", cursor:"pointer", fontSize:10, fontFamily:G.fontMono, fontWeight:500, background:unit === u ? `${BLUE}0.16)` : "transparent", color:unit === u ? G.blue : G.textSec }}>{u}</button>
            ))}
          </div>
        )}
      </div>
      <div className="no-sb" role="tablist" style={{ display:"flex", gap:6, overflowX:"auto", marginBottom:10 }}>
        {chips.map(id => { const on = sel === id; return (
          <button key={id || "all"} type="button" role="tab" aria-selected={on} onClick={() => setSel(id)}
            style={{ flex:"0 0 auto", height:28, padding:"0 12px", borderRadius:20, cursor:"pointer", fontSize:11, fontFamily:G.fontUI, fontWeight:on ? 600 : 500, whiteSpace:"nowrap",
              background:on ? `${BLUE}0.14)` : "transparent", color:on ? G.blue : G.textSec, border:`1px solid ${on ? `${BLUE}0.40)` : G.border}` }}>{id || "All"}</button>
        ); })}
      </div>

      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label={T("Mapa de sesiones")} style={{ width:"100%", height:"auto", display:"block" }}>
        <defs>
          <radialGradient id="sessGlow"><stop offset="0%" stopColor="#4f8ef5" stopOpacity="0.55"/><stop offset="55%" stopColor="#4f8ef5" stopOpacity="0.16"/><stop offset="100%" stopColor="#4f8ef5" stopOpacity="0"/></radialGradient>
        </defs>
        <path d={DOTS_PATH} fill="none" stroke={G.textMuted} strokeOpacity="0.55" strokeWidth="1.05" strokeLinecap="round" strokeDasharray={`0 ${DOT_STEP}`}/>
        {sel && (() => { // arco punteado de la sesión elegida hacia su solape más largo
          const ov = overlapOf(sel), from = SESSIONS.find(s => s.id === sel), to = ov && SESSIONS.find(s => s.id === ov.id);
          if (!to) return null;
          const [x1, y1] = project(from.hub); let [x2, y2] = project(to.hub);
          if (Math.abs(x2 - x1) > 180) x2 += x2 < x1 ? 360 : -360;   // por el camino corto del planisferio
          return <path d={`M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 26} ${x2} ${y2}`} fill="none" stroke="#4f8ef5" strokeOpacity="0.55" strokeWidth="0.8" strokeDasharray="3 3"/>;
        })()}
        {SESSIONS.map(s => {
          const [x, y] = project(s.hub), strong = sel === s.id, on = sel === null || strong;
          return (
            <g key={s.id} onClick={() => setSel(sel === s.id ? null : s.id)} style={{ cursor:"pointer" }}>
              <circle cx={x} cy={y} r={strong ? 26 : on ? 12 : 8} fill="url(#sessGlow)" opacity={strong ? 1 : on ? 0.7 : 0.35}/>
              {strong && [0, 1].map(k => (
                <circle key={k} cx={x} cy={y} r="4" fill="none" stroke="#4f8ef5" strokeWidth="1">
                  <animate attributeName="r" values="4;18" dur="2.2s" begin={`${k * 1.1}s`} repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.75;0" dur="2.2s" begin={`${k * 1.1}s`} repeatCount="indefinite"/>
                </circle>
              ))}
              {strong && <circle cx={x} cy={y} r="6" fill="none" stroke="#4f8ef5" strokeOpacity="0.8" strokeWidth="0.9"/>}
              <circle cx={x} cy={y} r={strong ? 3.4 : 2.4} fill={on ? "#4f8ef5" : G.textMuted}/>
              {strong && <circle cx={x} cy={y} r="1.3" fill="#fff"/>}
              {strong && (() => { // etiqueta tipo píldora junto al hub; a la izquierda si no cabe a la derecha
                const t = TAG[s.id], w = t.length * 4.1 + 10, left = x + 9 + w > MAP_W - 2, rx = left ? x - 9 - w : x + 9;
                return <g style={{ pointerEvents:"none" }}>
                  <rect x={rx} y={y - 6.5} width={w} height="13" rx="6.5" fill={G.bg} fillOpacity="0.8" stroke="#4f8ef5" strokeOpacity="0.5" strokeWidth="0.6"/>
                  <text x={rx + w / 2} y={y + 2.6} textAnchor="middle" fontSize="6.6" fill={G.textPrimary} style={{ fontFamily:G.fontUI }}>{t}</text>
                </g>;
              })()}
            </g>
          );
        })}
      </svg>

      <SessionLegend G={G} T={T} sessionId={sel} trades={list} stats={stats} unit={unit} fmtR={fmtR} fmtMoney={fmtMoney} color={color} onViewAll={() => onViewAll(sel)}/>
    </div>
  );
}
