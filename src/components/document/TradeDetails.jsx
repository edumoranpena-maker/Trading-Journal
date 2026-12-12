// Pestaña Detalles: documento continuo. Solo muestra lo registrado; las secciones vacías se omiten.
const CCY = { EUR:"€", USD:"$", GBP:"£", JPY:"¥", CHF:"Fr", AUD:"A$", CAD:"C$", NZD:"N$" };
const OTHER = { XAU:["Au","y"], GOLD:["Au","y"], XAG:["Ag"], BTC:["₿","y"], ETH:["Ξ"] };

function AssetIcon({ G, pair }) {
  const code = String(pair || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const badge = (txt, tone, i) => <span key={i} style={{ width:28, height:28, borderRadius:"50%", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:txt.length > 1 ? 10 : 13, fontWeight:600,
    background:tone ? G.yellowDim : G.surfaceHov, color:tone ? G.yellow : G.textPrimary, border:`2px solid ${G.bg}`, marginLeft:i ? -9 : 0 }}>{txt}</span>;
  const [a, b] = [code.slice(0, 3), code.slice(3, 6)];
  const parts = code.length === 6 && CCY[a] && CCY[b] ? [CCY[a], CCY[b]].map((c, i) => badge(c, false, i))
    : [badge(...(OTHER[code.slice(0, 3)] || [code.slice(0, 2) || "?"]).slice(0, 1), OTHER[code.slice(0, 3)]?.[1], 0)];
  return <span aria-hidden="true" style={{ display:"inline-flex", flexShrink:0 }}>{parts}</span>;
}

const mins = t => { const m = /^(\d{2}):(\d{2})/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
const hm = t => (t || "").slice(0, 5);
const num = v => v != null && v !== "" && Number.isFinite(Number(v));
const fmtDur = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
const signed = (v, d) => `${v > 0 ? "+" : v < 0 ? "-" : ""}${Math.abs(v).toFixed(d)}`;

export default function TradeDetails({ G, lang, trade: t, number }) {
  const L = (es, en) => lang === "en" ? en : es;
  const tone = v => v > 0 ? G.accent : v < 0 ? G.red : G.textPrimary;
  const label = { fontSize:11, textTransform:"uppercase", letterSpacing:"0.08em", color:G.textSec, fontFamily:G.fontDisplay };
  const big = { fontFamily:G.fontDisplay, fontWeight:700, lineHeight:1.1 };
  const section = (n, title, body) => <section style={{ borderTop:`1px solid ${G.border}`, padding:"22px 0" }}>
    <h2 style={{ fontFamily:G.fontDisplay, fontSize:18, fontWeight:700, marginBottom:16 }}>{n} · {title}</h2>{body}</section>;

  const date = new Date(`${t.date}T00:00:00`).toLocaleDateString(lang === "en" ? "en-US" : "es-ES", { day:"numeric", month:"short", year:"numeric" }).toUpperCase();
  const hasR = num(t.rr), hasPnl = num(t.pnl);
  const a = mins(t.hora), b = mins(t.exit_time);
  const duration = a !== null && b !== null ? fmtDur(b >= a ? b - a : b + 1440 - a) : null;
  const exec = { yes:L("Sí","Yes"), no:"No", no_entry:"No entry" }[t.ejecutado];

  // Eventos reales, en orden cronológico (una hora anterior a la entrada es del día siguiente).
  const ev = [];
  if (t.hora || num(t.entry_price)) ev.push({ k:L("Entrada","Entry"), t:t.hora, price:t.entry_price, dir:t.direction, text:L("Apertura de la posición.","Position opened."), rank:0 });
  (t.journey || []).forEach(e => ev.push(e.type === "sl"
    ? { k:L("Modificación del SL","Stop Loss change"), t:e.time, text:num(e.price) ? L(`Stop Loss movido a ${e.price}.`, `Stop Loss moved to ${e.price}.`) : L("Stop Loss modificado.","Stop Loss changed."), rank:1 }
    : { k:L("Salida parcial","Partial exit"), t:e.time, price:e.price, text:num(e.pct) ? L(`Cierre parcial · ${e.pct}% de la posición.`, `Partial close · ${e.pct}% of the position.`) : L("Cierre parcial.","Partial close."), rank:1 }));
  if (t.exit_time || num(t.exit_price)) ev.push({ k:L("Salida","Exit"), t:t.exit_time, price:t.exit_price, text:L("Cierre de la posición.","Position closed."), rank:2 });
  const when = e => { const m = mins(e.t); return m === null ? (e.rank === 2 ? 9999 : 0) : (a !== null && m < a ? m + 1440 : m); };
  ev.sort((x, y) => x.rank === 0 ? -1 : y.rank === 0 ? 1 : when(x) - when(y) || x.rank - y.rank);
  const showJourney = num(t.entry_price) || t.exit_time || num(t.exit_price) || (t.journey || []).length > 0;
  const setupBlock = (l, v) => v && <div style={{ marginBottom:16 }}><div style={label}>{l}</div><div style={{ ...big, fontSize:20, marginTop:4 }}>{v}</div></div>;
  const hasExc = num(t.mfe) || num(t.mae);

  return <article style={{ paddingTop:20 }}>
    <h2 style={{ ...big, fontSize:30, display:"flex", alignItems:"center", gap:10 }}><AssetIcon G={G} pair={t.pair}/>{t.pair}</h2>
    <p style={{ ...label, margin:"10px 0 22px" }}>Trade #{String(number).padStart(3, "0")} · {date} · {t.sesion}</p>

    <section style={{ borderTop:`1px solid ${G.border}`, padding:"22px 0" }}>
      <div style={label}>{L("Resultado","Result")}</div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", gap:12, margin:"10px 0 14px" }}>
        <div>
          {hasR && <div className="num" style={{ ...big, fontSize:40, color:tone(t.rr) }}>{signed(Number(t.rr), 1)}R</div>}
          {hasPnl && <><div style={{ ...label, marginTop:14, textTransform:"none", fontSize:13 }}>P&L</div><div className="num" style={{ ...big, fontSize:30, color:tone(t.pnl) }}>{t.pnl < 0 ? "-" : t.pnl > 0 ? "+" : ""}${Math.abs(t.pnl).toLocaleString("en-US", { maximumFractionDigits:2 })}</div></>}
        </div>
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
      <ol style={{ listStyle:"none", padding:0, margin:0 }}>{ev.map((e, i) => <li key={i} style={{ display:"flex", gap:16 }}>
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", width:18 }}>
          <span style={{ fontSize:17, fontWeight:600 }}>{i + 1}</span>
          {i < ev.length - 1 && <span style={{ flex:1, width:2, background:G.border, margin:"6px 0" }}/>}
        </div>
        <div style={{ paddingBottom:i < ev.length - 1 ? 20 : 0 }}>
          <div style={{ fontSize:19, fontWeight:700, fontFamily:G.fontDisplay }}>{e.k}</div>
          <div className="num" style={{ fontSize:13, color:G.textSec, margin:"4px 0" }}>{[hm(e.t), e.dir && (e.dir === "long" ? "Long" : "Short"), num(e.price) && e.price].filter(Boolean).join(" · ")}</div>
          <div style={{ fontSize:16, lineHeight:1.4 }}>{e.text}</div>
        </div>
      </li>)}</ol></>)}

    {(t.setup || t.modelo || (t.confluencias || []).length > 0) && section("04", "Setup & execution", <>
      {setupBlock("Setup", t.setup)}{setupBlock(L("Modelo de ejecución","Execution model"), t.modelo)}
      {(t.confluencias || []).length > 0 && <div><div style={label}>{L("Confluencias","Confluences")}</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:8 }}>{t.confluencias.map(c => <span key={c} style={{ background:G.blueDim, color:G.blue, borderRadius:999, padding:"6px 12px", fontSize:14 }}>{c}</span>)}</div></div>}
    </>)}
  </article>;
}
