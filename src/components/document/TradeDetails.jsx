// Pestaña Detalles: documento continuo. Solo muestra lo registrado; las secciones vacías se omiten.
import { INSTRUMENT_LOGOS, tickerOf } from "../../lib/instrumentLogos";

const mins = t => { const m = /^(\d{2}):(\d{2})/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
const hm = t => (t || "").slice(0, 5);
const num = v => v != null && v !== "" && Number.isFinite(Number(v));
const fmtDur = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
const signed = (v, d) => `${v > 0 ? "+" : v < 0 ? "-" : ""}${Math.abs(v).toFixed(d)}`;
const svg = (children) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink:0 }}>{children}</svg>;
const SetupIcon = () => svg(<><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></>);
const ExecIcon = () => svg(<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>);

export default function TradeDetails({ G, lang, trade: t, number }) {
  const L = (es, en) => lang === "en" ? en : es;
  const tone = v => v > 0 ? G.accent : v < 0 ? G.red : G.textPrimary;
  const label = { fontSize:11, textTransform:"uppercase", letterSpacing:"0.08em", color:G.textSec, fontFamily:G.fontDisplay };
  const big = { fontFamily:G.fontDisplay, fontWeight:700, lineHeight:1.1 };
  const section = (n, title, body) => <section style={{ borderTop:`1px solid ${G.border}`, padding:"22px 0" }}>
    <h2 style={{ fontFamily:G.fontDisplay, fontSize:18, fontWeight:700, marginBottom:16 }}>{n} · {title}</h2>{body}</section>;

  const ticker = tickerOf(t.pair), logo = INSTRUMENT_LOGOS[ticker];
  const date = new Date(`${t.date}T00:00:00`).toLocaleDateString(lang === "en" ? "en-US" : "es-ES", { day:"numeric", month:"short", year:"numeric" }).toUpperCase();
  const hasR = num(t.rr), hasPnl = num(t.pnl);
  const a = mins(t.hora), b = mins(t.exit_time);
  const duration = a !== null && b !== null ? fmtDur(b >= a ? b - a : b + 1440 - a) : null;
  const exec = { yes:L("Sí","Yes"), no:"No", no_entry:"No entry" }[t.ejecutado];
  const exitTone = hasR ? tone(Number(t.rr)) : G.textPrimary;
  const dirTone = t.direction === "long" ? G.accent : t.direction === "short" ? G.red : G.textSec;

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

  // Nodo de cada tipo de evento (sobrio; el color solo aporta significado)
  const node = e => {
    const base = { flexShrink:0, boxSizing:"border-box" };
    if (e.kind === "entry") return <span style={{ ...base, width:12, height:12, borderRadius:"50%", background:dirTone, margin:"4px 0" }}/>;
    if (e.kind === "sl") return <span style={{ ...base, width:10, height:10, background:G.bg, border:`2px solid ${G.yellow}`, transform:"rotate(45deg)", margin:"5px 1px" }}/>;
    if (e.kind === "partial") return <span style={{ ...base, width:12, height:12, borderRadius:"50%", background:G.bg, border:`2px solid ${G.blue}`, margin:"4px 0" }}/>;
    return <span style={{ ...base, width:20, height:20, borderRadius:"50%", background:exitTone, boxShadow:`0 0 0 4px ${G.bg}, 0 0 0 5px ${exitTone}`, margin:"1px -2px 0" }}/>;
  };
  const labelWithIcon = (icon, text) => <div style={{ ...label, display:"flex", alignItems:"center", gap:6 }}>{icon}{text}</div>;
  const setupBlock = (icon, l, v) => v && <div style={{ marginBottom:16 }}>{labelWithIcon(icon, l)}<div style={{ ...big, fontSize:20, marginTop:6 }}>{v}</div></div>;
  const hasExc = num(t.mfe) || num(t.mae);

  return <article style={{ paddingTop:20 }}>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12 }}>
      <h2 style={{ ...big, fontSize:30, display:"flex", alignItems:"center", gap:10, minWidth:0 }}>
        {logo && <img src={logo} alt="" width="32" height="32" style={{ borderRadius:"50%", flexShrink:0 }}/>}
        <span style={{ overflowWrap:"anywhere" }}>{ticker}</span>
      </h2>
      {hasR && <div className="num" style={{ ...big, fontSize:30, color:tone(Number(t.rr)), whiteSpace:"nowrap" }}>{signed(Number(t.rr), 1)}R</div>}
    </div>
    <p style={{ ...label, margin:"10px 0 22px" }}>Trade #{String(number).padStart(3, "0")} · {date} · {t.sesion}</p>

    <section style={{ borderTop:`1px solid ${G.border}`, padding:"22px 0" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", gap:12, marginBottom:14 }}>
        <div>{hasPnl && <><div style={{ ...label, textTransform:"none", fontSize:13 }}>P&L</div><div className="num" style={{ ...big, fontSize:30, color:tone(t.pnl) }}>{t.pnl < 0 ? "-" : t.pnl > 0 ? "+" : ""}${Math.abs(t.pnl).toLocaleString("en-US", { maximumFractionDigits:2 })}</div></>}</div>
        {duration && <div style={{ textAlign:"right" }}><div style={{ ...label, textTransform:"none", fontSize:13 }}>{L("Duración","Duration")}</div><div style={{ ...big, fontSize:22 }}>{duration}</div></div>}
      </div>
      <p style={{ fontSize:13, color:G.textSec }}>Capital: ${Number(t.capital).toLocaleString("en-US")} · {L("Ejecutado","Executed")}: {exec}</p>
    </section>

    {hasExc && section("02", L("Excursiones","Excursions"), <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
      {num(t.mfe) && <div><div className="num" style={{ ...big, fontSize:36 }}>{Number(t.mfe)}R</div><div style={{ ...big, fontSize:20, marginTop:18 }}>MFE</div><div style={{ fontSize:15, color:G.textSec, marginTop:6 }}>Maximum favorable excursion</div></div>}
      {num(t.mae) && <div><div className="num" style={{ ...big, fontSize:36 }}>{Number(t.mae)}R</div><div style={{ ...big, fontSize:20, marginTop:18 }}>MAE</div><div style={{ fontSize:15, color:G.textSec, marginTop:6 }}>Maximum adverse excursion</div></div>}
    </div>)}

    {showJourney && section("03", "Trade journey", <>
      {a !== null && b !== null && <p className="num" style={{ fontSize:13, color:G.textSec, marginBottom:16 }}>{hm(t.hora)} — {hm(t.exit_time)}</p>}
      <ol style={{ listStyle:"none", padding:0, margin:0 }}>{ev.map((e, i) => { const last = e.kind === "exit", gap = i < ev.length - 1;
        return <li key={i} style={{ display:"flex", gap:12 }}>
          <div style={{ width:48, textAlign:"right", flexShrink:0 }}>
            {e.t && <div className="num" style={{ fontSize:15, fontWeight:700 }}>{hm(e.t)}</div>}
            {elapsed(e) && <div className="num" style={{ fontSize:11, color:G.textMuted, marginTop:2 }}>+{elapsed(e)}</div>}
          </div>
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", width:20, flexShrink:0 }}>
            {node(e)}{gap && <span style={{ flex:1, width:2, background:G.border, margin:"4px 0" }}/>}
          </div>
          <div style={{ paddingBottom:gap ? 22 : 0, minWidth:0 }}>
            <div style={{ fontSize:last ? 22 : 17, fontWeight:700, fontFamily:G.fontDisplay, color:last ? exitTone : G.textPrimary }}>{e.k}</div>
            {(e.dir || num(e.price) || num(e.pct)) && <div className="num" style={{ fontSize:last ? 16 : 13, color:last ? G.textPrimary : G.textSec, margin:"4px 0" }}>
              {[e.dir && (e.dir === "long" ? "Long" : "Short"), num(e.price) && e.price].filter(Boolean).join(" · ")}
              {num(e.pct) && <span style={{ color:G.blue, fontWeight:700 }}>{num(e.price) ? " · " : ""}{e.pct}% {L("cerrado","closed")}</span>}
            </div>}
            <div style={{ fontSize:last ? 16 : 15, lineHeight:1.4, color:G.textPrimary }}>{e.text}</div>
          </div>
        </li>; })}</ol></>)}

    {(t.setup || t.modelo || (t.confluencias || []).length > 0) && section("04", "Setup & execution", <>
      {setupBlock(<SetupIcon/>, "Setup", t.setup)}{setupBlock(<ExecIcon/>, L("Modelo de ejecución","Execution model"), t.modelo)}
      {(t.confluencias || []).length > 0 && <div><div style={label}>{L("Confluencias","Confluences")}</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:8 }}>{t.confluencias.map(c => <span key={c} style={{ background:G.blueDim, color:G.blue, borderRadius:999, padding:"6px 12px", fontSize:14 }}>{c}</span>)}</div></div>}
    </>)}
  </article>;
}
