// Pestaña Detalles: ficha de análisis. Solo muestra lo registrado.
import { tradeLabel } from "../../lib/tradeNumber";
import { INSTRUMENT_LOGOS, tickerOf } from "../../lib/instrumentLogos";
import ValidityStars, { isValidModel } from "./ValidityStars";

const mins = t => { const m = /^(\d{2}):(\d{2})/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
const hm = t => (t || "").slice(0, 5);
const num = v => v != null && v !== "" && Number.isFinite(Number(v));
const fmtDur = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
const signed = (v, d) => `${v > 0 ? "+" : v < 0 ? "-" : ""}${Math.abs(v).toFixed(d)}`;
const money = v => `$${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits:2 })}`;

// Iconos Lucide (ISC), en línea para no añadir dependencias. `confluences` replica el de la referencia.
const ICONS = {
  wallet:<><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></>,
  shield:<><path d="M20 13c0 5-3.500 7.500-7.660 8.950a1 1 0 0 1-.670-.010C7.500 20.500 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.500-1.200 6.240-2.720a1.170 1.170 0 0 1 1.520 0C14.510 3.810 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></>,
  check:<><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></>,
  star:<path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500-4.800-4.600 6.600-.900z"/>,
  target:<><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></>,
  zap:<path d="M4 14a1 1 0 0 1-.780-1.630l9.900-10.200a.500.500 0 0 1 .860.460l-1.920 6.020A1 1 0 0 0 13 10h7a1 1 0 0 1 .780 1.630l-9.900 10.200a.500.500 0 0 1-.860-.460l1.920-6.020A1 1 0 0 0 11 14z"/>,
  confluences:<><path d="M7 4h10a2 2 0 0 1 1.700 1l2 3.500a1 1 0 0 1-.900 1.500H4.200a1 1 0 0 1-.900-1.500l2-3.500A2 2 0 0 1 7 4z"/><path d="M3 15h18M4 20h16"/></>,
  clock:<><circle cx="12" cy="12" r="10"/><path d="M12 6v6l-3 3"/></>,
  entry:<><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5" fill="currentColor"/></>,
  sl:<><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></>,
  partial:<><circle cx="6" cy="6" r="3"/><path d="M8.120 8.120 12 12"/><path d="M20 4 8.120 15.880"/><circle cx="6" cy="18" r="3"/><path d="M14.800 14.800 20 20"/></>,
  exit:<path d="M4 22v-7m0 0V4s1-1 4-1 5 2 8 2 4-1 4-1v11s-1 1-4 1-5-2-8-2-4 1-4 1z"/>,
  up:<><path d="M16 7h6v6"/><path d="m22 7-8.500 8.500-5-5L2 17"/></>,
  down:<><path d="M16 17h6v-6"/><path d="m22 17-8.500-8.500-5 5L2 7"/></>,
};
const Icon = ({ name, size = 16, color }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink:0, color }}>{ICONS[name]}</svg>;

// Móvil y escritorio tienen su propia distribución; no es una comprimida de la otra.
const css = G => `
.td{max-width:960px;margin:0 auto;padding-top:20px;overflow-wrap:anywhere}
.td h2,.td h3,.td p,.td dl,.td dd{margin:0}
.td section{border-top:1px solid ${G.border};padding:20px 0}
.td-metrics{display:grid;grid-template-columns:1fr 1fr;gap:20px 16px}
.td-fields,.td-exc{display:grid;grid-template-columns:1fr 1fr;gap:18px 16px}
.td-fields>div,.td-metrics>div,.td-exc>div{min-width:0}
.td-journey{list-style:none;padding:0;margin:0}
.td-journey li{position:relative;display:grid;grid-template-columns:22px 1fr auto;column-gap:12px;align-items:center;align-content:start;padding-bottom:22px}
.td-journey li:last-child{padding-bottom:0}
.td-journey li:not(:last-child)::after{content:"";position:absolute;left:10px;top:26px;bottom:4px;width:2px;background:${G.border}}
.td-node{grid-area:1/1;display:flex;justify-content:center}
.td-title{grid-area:1/2}
.td-time{grid-area:1/3}
.td-body{grid-area:2/2/3/4;margin-top:6px}
.td-el-d{display:none}
@media (max-width:339px){.td-fields,.td-exc{grid-template-columns:1fr}}
@media (min-width:760px){
  .td-metrics{grid-template-columns:repeat(4,1fr);gap:0}
  .td-metrics>div{padding:0 20px;border-left:1px solid ${G.border}}
  .td-metrics>div:first-child{padding-left:0;border-left:none}
  .td-fields,.td-exc{gap:16px 0}
  .td-fields>div:nth-child(even),.td-exc>div+div{padding-left:28px;border-left:1px solid ${G.border}}
  .td-journey{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));row-gap:24px}
  .td-journey li{display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 8px}
  .td-journey li:not(:last-child)::after{left:calc(50% + 18px);right:auto;width:calc(100% - 36px);top:10px;bottom:auto;height:2px}
  .td-node{margin-bottom:8px}
  .td-time{order:1;display:flex;gap:4px;justify-content:center}
  .td-title{order:2;margin-top:4px}
  .td-body{order:3}
  .td-el-d{display:inline}
  .td-el-m{display:none}
  .td-time>span+span::before{content:"· "}
}`;

export default function TradeDetails({ G, lang, trade: t, number, initialCapital }) {
  const L = (es, en) => lang === "en" ? en : es;
  const tone = v => v > 0 ? G.accent : v < 0 ? G.red : G.textPrimary;
  const strong = { fontFamily:G.fontDisplay, fontWeight:700, lineHeight:1.2 };
  const labelStyle = { display:"flex", alignItems:"center", gap:7, fontSize:12, color:G.textSec, fontFamily:G.fontUI, marginBottom:8 };
  const label = (icon, text) => <div style={labelStyle}><Icon name={icon}/>{text}</div>;
  const h3 = { ...strong, fontSize:16 };

  const ticker = tickerOf(t.pair), logo = INSTRUMENT_LOGOS[ticker];
  const date = new Date(`${t.date}T00:00:00`).toLocaleDateString(lang === "en" ? "en-US" : "es-ES", { day:"numeric", month:"short", year:"numeric" })
    .replace(/[a-z]/, c => c.toUpperCase()).replace(/\./g, "");
  const hasR = num(t.rr), a = mins(t.hora);
  const exec = { yes:L("Sí","Yes"), no:"No", no_entry:"No entry" }[t.ejecutado] || "—";
  // % de riesgo sobre el capital inicial de la sesión; sin capital definido no se calcula.
  const pct = num(t.capital) && Number(initialCapital) > 0 ? Number(t.capital) / Number(initialCapital) * 100 : null;
  const pctText = pct === null ? null : pct > 0 && pct < 0.01 ? "<0.01%" : `${pct.toLocaleString("en-US", { maximumFractionDigits:2 })}%`;
  const confluences = (t.confluencias || []).join(", ");

  // Eventos reales, en orden cronológico (una hora anterior a la entrada es del día siguiente).
  const ev = [];
  if (t.hora || num(t.entry_price)) ev.push({ kind:"entry", k:L("Entrada","Entry"), t:t.hora, price:t.entry_price, dir:t.direction, text:L("Apertura de la posición.","Position opened."), rank:0 });
  (t.journey || []).forEach(e => ev.push(e.type === "sl"
    ? { kind:"sl", k:L("Modificación del SL","Stop Loss change"), t:e.time, text:num(e.price) ? L(`Stop Loss movido a ${e.price}.`, `Stop Loss moved to ${e.price}.`) : L("Stop Loss modificado.","Stop Loss changed."), rank:1 }
    : { kind:"partial", k:L("Salida parcial","Partial exit"), t:e.time, price:e.price, pct:e.pct, text:num(e.pct) ? L(`Cierre parcial · ${e.pct}% de la posición.`, `Partial close · ${e.pct}% of the position.`) : L("Cierre parcial.","Partial close."), rank:1 }));
  if (t.exit_time || num(t.exit_price)) ev.push({ kind:"exit", k:L("Salida","Exit"), t:t.exit_time, price:t.exit_price, text:L("Cierre de la posición.","Position closed."), rank:2 });
  const when = e => { const m = mins(e.t); return m === null ? (e.rank === 2 ? 9999 : 0) : (a !== null && m < a ? m + 1440 : m); };
  ev.sort((x, y) => x.rank === 0 ? -1 : y.rank === 0 ? 1 : when(x) - when(y) || x.rank - y.rank);
  const showJourney = num(t.entry_price) || t.exit_time || num(t.exit_price) || (t.journey || []).length > 0;
  const elapsed = e => { const m = mins(e.t); return e.kind === "entry" || m === null || a === null ? null : fmtDur(when(e) - a); };
  const nodeColor = { entry:t.direction === "short" ? G.red : t.direction === "long" ? G.accent : G.textSec, sl:G.textSec, partial:G.blue, exit:hasR ? tone(Number(t.rr)) : G.textSec };

  const field = (icon, name, value) => <div>{label(icon, name)}<div style={{ ...strong, fontSize:16 }}>{value || "—"}</div></div>;
  const excursion = (value, icon, name, text, color) => num(value) && <div>
    <div style={{ display:"flex", alignItems:"center", gap:10, color }}><Icon name={icon} size={18}/><span className="num" style={{ ...strong, fontSize:26 }}>{Number(value)}R</span></div>
    <div style={{ ...strong, fontSize:13, marginTop:8 }}>{name}</div>
    <p style={{ fontSize:12, lineHeight:1.4, color:G.textSec, marginTop:3 }}>{text}</p></div>;

  return <article className="td">
    <style>{css(G)}</style>
    <header style={{ paddingBottom:20 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12 }}>
        <h2 style={{ ...strong, fontSize:28, display:"flex", alignItems:"center", gap:10, minWidth:0 }}>
          {logo && <img src={logo} alt="" width="30" height="30" style={{ borderRadius:"50%", flexShrink:0 }}/>}{ticker}
        </h2>
        {hasR && <div className="num" style={{ ...strong, fontSize:28, color:tone(Number(t.rr)), whiteSpace:"nowrap" }}>{signed(Number(t.rr), 1)}R</div>}
      </div>
      <p className="num" style={{ fontSize:13, color:G.textSec, marginTop:6 }}>{[tradeLabel(number), date, hm(t.hora)].filter(Boolean).join(" · ")}</p>
    </header>

    <section aria-label={L("Resumen","Summary")}><div className="td-metrics">
      <div>{label("wallet", "P&L")}<div className="num" style={{ ...strong, fontSize:26, color:num(t.pnl) ? tone(Number(t.pnl)) : G.textSec, opacity:t.ejecutado === "no" ? 0.5 : 1 }}>{num(t.pnl) ? `${t.pnl > 0 ? "+" : t.pnl < 0 ? "-" : ""}${money(t.pnl)}` : "—"}</div></div>
      <div>{label("shield", L("Riesgo","Risk"))}<div className="num" style={{ ...strong, fontSize:18 }}>{num(t.capital) ? money(t.capital) : "—"}{pctText && <span style={{ fontSize:13, fontWeight:400, color:G.textSec }}> ({pctText})</span>}</div></div>
      <div>{label("check", L("Ejecutado","Executed"))}<div style={{ ...strong, fontSize:18 }}>{exec}</div></div>
      <div>{label("star", L("Validez","Validity"))}<ValidityStars G={G} lang={lang} value={t.validez}/>
        {num(t.validez) && <div style={{ fontSize:11, color:G.textSec, marginTop:6 }}>{isValidModel(t.validez) ? L("Modelo válido","Valid model") : L("Modelo no válido","Invalid model")}</div>}</div>
    </div></section>

    <section><h3 style={{ ...h3, marginBottom:16 }}>Setup &amp; Execution</h3><div className="td-fields">
      {field("target", "Setup", t.setup)}{field("zap", L("Modelo de ejecución","Execution model"), t.modelo)}
      {field("confluences", L("Confluencias","Confluences"), confluences)}{field("clock", L("Sesión","Session"), t.sesion)}
    </div></section>

    {showJourney && <section>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10, marginBottom:18 }}>
        <h3 style={h3}>Trade Journey</h3>
        {t.hora && t.exit_time && <span className="num" style={{ fontSize:12, color:G.textSec, background:G.surface, borderRadius:999, padding:"4px 12px", whiteSpace:"nowrap" }}>{hm(t.hora)} — {hm(t.exit_time)}</span>}
      </div>
      <ol className="td-journey">{ev.map((e, i) => <li key={i}>
        <span className="td-node"><Icon name={e.kind} size={22} color={nodeColor[e.kind]}/></span>
        <div className="td-title" style={{ ...strong, fontSize:15 }}>{e.k}</div>
        <div className="td-time num" style={{ fontSize:12, color:G.textSec }}>{e.t && <span>{hm(e.t)}</span>}{elapsed(e) && <span className="td-el-d">+{elapsed(e)}</span>}</div>
        <div className="td-body num" style={{ fontSize:13, lineHeight:1.45 }}>
          {elapsed(e) && <div className="td-el-m" style={{ color:G.textSec, fontSize:12 }}>+{elapsed(e)}</div>}
          {(e.dir || num(e.price) || num(e.pct)) && <div>{[e.dir && (e.dir === "long" ? "Long" : "Short"), num(e.price) && e.price, num(e.pct) && `${e.pct}% ${L("cerrado","closed")}`].filter(Boolean).join(" · ")}</div>}
          <div style={{ color:G.textSec }}>{e.text}</div></div>
      </li>)}</ol>
    </section>}

    {(num(t.mfe) || num(t.mae)) && <section><h3 style={{ ...h3, marginBottom:16 }}>{L("Excursiones","Excursions")}</h3><div className="td-exc">
      {excursion(t.mfe, "up", "MFE", L("Excursión favorable máxima: lo más que avanzó a favor.","Maximum favorable excursion: the furthest it moved in your favor."), G.accent)}
      {excursion(t.mae, "down", "MAE", L("Excursión adversa máxima: lo más que fue en contra.","Maximum adverse excursion: the furthest it moved against you."), G.red)}
    </div></section>}
  </article>;
}
