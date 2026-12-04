// ─── Track Record report ───────────────────────────────────────────────────────
// Reporte visual (estilo "hoja" clara, 1024 × 1536 px por página) con:
// resumen en R, win rate, métricas clave, curva de equity y tabla de trades.
// Se pagina solo si hay más trades de los que caben en una página.
//
// Es un componente puramente visual: recibe los trades ya filtrados por período.

export const TR_PAGE_W = 1024;
export const TR_PAGE_H = 1536;
const FIRST_PAGE_ROWS = 10;  // página 1 lleva resumen + curva, caben 10 filas
const NEXT_PAGE_ROWS  = 24;  // páginas siguientes: solo cabecera + tabla

const C = {
  ink:   "#0b1b3a",
  sub:   "#51607c",
  rule:  "#d8dde6",
  green: "#12a150",
  greenFill: "rgba(18,161,80,0.12)",
  red:   "#d92d20",
  be:    "#64748b",
};
const FONT = "'Inter','Helvetica Neue',Helvetica,Arial,sans-serif";

// ── Formato ───────────────────────────────────────────────────────────────────
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function parseLocal(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Date(y, m - 1, d);
}
function trim(n, dec) {
  const v = Math.round(n * 10 ** dec) / 10 ** dec;
  return Object.is(v, -0) || v === 0 ? "0" : String(v);
}
// "+8.2R" / "-3R" / "0R"
const fmtSigned = (n, dec = 1) => { const s = trim(n, dec); return (parseFloat(s) > 0 ? "+" : "") + s + "R"; };

const MONTH_FULL = ["January","February","March","April","May","June","July","August","September","October","November","December"];
// Nombre del período mostrado arriba a la derecha: "November 2026" / "Q4 2026" / "2026"
export function periodDisplayName(tf, periodId) {
  const id = String(periodId || "");
  if (tf === "monthly") {
    const [y, mStr] = id.split("-");
    const m = parseInt(mStr, 10);
    // periodId usa mes 0-based (como Date.getMonth()); no restar 1
    const month = MONTH_FULL[m] || MONTH_FULL[m - 1] || "";
    return month && y ? `${month} ${y}` : month || id;
  }
  if (tf === "quarterly") {
    const parts = id.split("-Q");
    if (parts.length === 2) return `Q${parts[1]} ${parts[0]}`;
    return id;
  }
  if (tf === "annual")    return id;
  if (tf === "weekly")    return "Week";
  return "All-Time";
}

const SESSION_SHORT = { "New York":"New York", "Londres":"London", "Overlap (Lon/NY)":"Overlap" };

// ── Datos ─────────────────────────────────────────────────────────────────────
/**
 * @param trades        trades del período (se usan solo los ejecutados)
 * @param getResult     función de la app: trade → "Win" | "Loss" | "BE" | null
 * @param tf            timeframe: "monthly" | "quarterly" | "annual" | "weekly" | "alltime"
 */
export function buildTrackRecordData(trades, getResult, tf) {
  const exec = trades
    .filter(t => t.ejecutado)
    .map((t, i) => ({ t, i, d: parseLocal(t.date) }))
    .sort((a, b) => (a.d - b.d) || String(a.t.hora || "").localeCompare(String(b.t.hora || "")) || (a.i - b.i));

  const rows = exec.map(({ t, d }) => ({
    dateLabel: `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`,
    pair:    t.pair,
    session: SESSION_SHORT[t.sesion] || t.sesion || "",
    setup:   t.setup || "",
    result:  getResult(t),
    rr:      t.rr,
  }));

  const wins   = rows.filter(r => r.result === "Win");
  const losses = rows.filter(r => r.result === "Loss");
  const bes    = rows.filter(r => r.result === "BE");

  const totalR  = rows.reduce((s, r) => s + r.rr, 0);
  const wl      = wins.length + losses.length;
  const winRate = wl ? (wins.length / wl) * 100 : 0;
  const avgWin  = wins.length ? wins.reduce((s, r) => s + r.rr, 0) / wins.length : 0;
  const grossW  = wins.reduce((s, r) => s + r.rr, 0);
  const grossL  = Math.abs(losses.reduce((s, r) => s + r.rr, 0));
  const profitFactor = grossL > 0 ? (grossW / grossL).toFixed(2) : (grossW > 0 ? "∞" : "—");

  // Equity en R (parte de 0) y max drawdown
  const equity = [0];
  let peak = 0, maxDD = 0;
  rows.forEach(r => {
    const v = equity[equity.length - 1] + r.rr;
    equity.push(v);
    if (v > peak) peak = v;
    maxDD = Math.max(maxDD, peak - v);
  });

  return {
    rows, equity,
    counts: { total: rows.length, wins: wins.length, losses: losses.length, bes: bes.length },
    totalR, winRate, avgWin, maxDD, profitFactor,
  };
}

export function paginateRows(rows) {
  if (!rows.length) return [[]];
  const pages = [rows.slice(0, FIRST_PAGE_ROWS)];
  for (let i = FIRST_PAGE_ROWS; i < rows.length; i += NEXT_PAGE_ROWS) pages.push(rows.slice(i, i + NEXT_PAGE_ROWS));
  return pages;
}

const TF_TITLE = { weekly:"Weekly", monthly:"Monthly", quarterly:"Quarterly", annual:"Annual", alltime:"All-Time" };

// ── Piezas visuales ───────────────────────────────────────────────────────────
function EquityChart({ equity, positive }) {
  const W = 914, H = 215, padY = 18, padX = 6;
  const n = equity.length;
  const min = Math.min(0, ...equity), max = Math.max(0, ...equity);
  const span = (max - min) || 1;
  const x = i => padX + (n === 1 ? 0 : (i / (n - 1)) * (W - padX * 2));
  const y = v => padY + (1 - (v - min) / span) * (H - padY * 2);
  const pts  = equity.map((v, i) => [x(i), y(v)]);
  const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const base = y(0);
  const area = `${line} L${pts[n - 1][0].toFixed(1)},${base.toFixed(1)} L${pts[0][0].toFixed(1)},${base.toFixed(1)} Z`;
  const col  = positive ? C.green : C.red;
  const fill = positive ? C.greenFill : "rgba(217,45,32,0.10)";
  const dotR = n <= 40 ? 5 : n <= 100 ? 3 : 0;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display:"block" }}>
      <path d={area} fill={fill}/>
      <line x1={0} x2={W} y1={base} y2={base} stroke={C.sub} strokeWidth={1.2} strokeDasharray="5 5" opacity={0.7}/>
      <path d={line} fill="none" stroke={col} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round"/>
      {dotR > 0 && pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={dotR} fill={col}/>)}
    </svg>
  );
}

function Rule({ weight = 1, color = C.rule, style }) {
  return <div style={{ height:weight, background:color, width:"100%", flexShrink:0, ...style }}/>;
}

function PageHeader({ traderName, title, range, compact }) {
  return (
    <>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end" }}>
        <div>
          <div style={{ fontSize:22, letterSpacing:"0.04em", color:C.sub, fontWeight:500, textTransform:"uppercase" }}>{traderName}</div>
          <div style={{ fontSize:compact ? 40 : 56, fontWeight:800, color:C.ink, letterSpacing:"-0.02em", lineHeight:1.12, marginTop:compact ? 8 : 14 }}>{title}</div>
        </div>
        <div style={{ fontSize:40, color:C.ink, fontWeight:600, paddingBottom:compact ? 6 : 10 }}>{range}</div>
      </div>
      <Rule weight={2.5} color={C.ink} style={{ marginTop:compact ? 14 : 18 }}/>
    </>
  );
}

function TableHead() {
  const h = { fontSize:20, letterSpacing:"0.03em", color:C.sub, textTransform:"uppercase" };
  return (
    <div style={{ display:"flex", padding:"0 0 12px", borderBottom:`1.5px solid ${C.rule}` }}>
      <div style={{ ...h, width:176 }}>Date</div>
      <div style={{ ...h, width:150 }}>Pair</div>
      <div style={{ ...h, width:150 }}>Session</div>
      <div style={{ ...h, flex:1 }}>Setup</div>
      <div style={{ ...h, width:105, textAlign:"right" }}>Result</div>
    </div>
  );
}

function TradeRow({ r }) {
  const col = r.result === "Win" ? C.green : r.result === "Loss" ? C.red : C.be;
  const txt = r.result === "BE" ? "BE" : fmtSigned(r.rr, 2);
  const cell = { fontSize:24, color:C.ink, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" };
  return (
    <div style={{ display:"flex", alignItems:"center", height:47.5, borderBottom:`1px solid ${C.rule}` }}>
      <div style={{ ...cell, width:176 }}>{r.dateLabel}</div>
      <div style={{ ...cell, width:150 }}>{r.pair}</div>
      <div style={{ ...cell, width:150 }}>{r.session}</div>
      <div style={{ ...cell, flex:1, paddingRight:12 }}>{r.setup}</div>
      <div style={{ ...cell, width:105, textAlign:"right", fontWeight:600, color:col, overflow:"visible" }}>{txt}</div>
    </div>
  );
}

function Legend() {
  return (
    <div style={{ marginTop:"auto" }}>
      <Rule weight={2} color={C.ink}/>
      <div style={{ fontSize:15, color:C.sub, paddingTop:14, display:"flex", justifyContent:"space-between", whiteSpace:"nowrap" }}>
        <span>Max DD = Maximum Equity Drawdown</span><span>|</span>
        <span>Avg. Win = Average Winning Trade</span><span>|</span>
        <span>Profit Factor = Gross Profit / Gross Loss</span>
      </div>
    </div>
  );
}

// ── Página ────────────────────────────────────────────────────────────────────
export function TrackRecordPage({ data, rows, pageIndex, totalPages, traderName, tf, periodName }) {
  const first = pageIndex === 0;
  const { counts, totalR, winRate, avgWin, maxDD, profitFactor, equity } = data;
  const title = `${TF_TITLE[tf] || ""} Track Record`.trim();
  const positive = totalR >= 0;
  const stat = { fontSize:50, fontWeight:700, color:C.ink, letterSpacing:"-0.01em", lineHeight:1.1 };
  const statLbl = { fontSize:21, color:C.sub, textTransform:"uppercase", letterSpacing:"0.03em", marginTop:4 };

  return (
    <div className="tr-page" style={{
      width:TR_PAGE_W, height:TR_PAGE_H, boxSizing:"border-box", background:"#fff", color:C.ink,
      fontFamily:FONT, padding:"46px 55px 40px", display:"flex", flexDirection:"column", overflow:"hidden", position:"relative",
    }}>
      <PageHeader traderName={traderName} title={first ? title : `${title} (pag. ${pageIndex + 1})`} range={periodName} compact={!first}/>

      {first && (
        <>
          {/* Resultado + win rate */}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", padding:"26px 0 22px" }}>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center" }}>
              <div style={{ fontSize:66, fontWeight:800, color:positive ? C.green : C.red, letterSpacing:"-0.02em", lineHeight:1 }}>{fmtSigned(totalR, 2)}</div>
              <div style={{ fontSize:26, color:C.sub, marginTop:12 }}>{counts.wins}W - {counts.losses}L - {counts.bes}BE</div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:66, fontWeight:800, color:winRate >= 50 ? C.green : C.red, letterSpacing:"-0.02em", lineHeight:1 }}>{winRate.toFixed(1)}%</div>
              <div style={{ fontSize:26, color:C.sub, marginTop:12 }}>Win Rate (Ex BE)</div>
            </div>
          </div>
          <Rule/>

          {/* 4 métricas */}
          <div style={{ display:"flex", padding:"16px 0" }}>
            {[
              { v: String(counts.total),     l: "Trades" },
              { v: fmtSigned(avgWin, 1),     l: "Avg. Win" },
              { v: maxDD > 0 ? `-${trim(maxDD, 1)}R` : "0R", l: "Max. DD" },
              { v: String(profitFactor),     l: "Profit Factor" },
            ].map((m, i) => (
              <div key={m.l} style={{ flex:1, paddingLeft:i ? 28 : 4, borderLeft:i ? `1.5px solid ${C.rule}` : "none" }}>
                <div style={stat}>{m.v}</div>
                <div style={statLbl}>{m.l}</div>
              </div>
            ))}
          </div>
          <Rule/>

          {/* Equity curve */}
          <div style={{ fontSize:23, color:C.sub, textTransform:"uppercase", letterSpacing:"0.03em", padding:"22px 0 10px" }}>Equity Curve (R)</div>
          <EquityChart equity={equity} positive={positive}/>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:23, fontWeight:500, padding:"14px 0 22px" }}>
            <span style={{ color:C.sub, textTransform:"uppercase" }}>Start: 0R</span>
            <span style={{ color:positive ? C.green : C.red, textTransform:"uppercase" }}>Close: {fmtSigned(totalR, 2)}</span>
          </div>
          <Rule/>
        </>
      )}

      {/* Tabla */}
      <div style={{ paddingTop:first ? 38 : 30 }}>
        <TableHead/>
        {rows.map((r, i) => <TradeRow key={i} r={r}/>)}
      </div>

      <Legend/>
      {totalPages > 1 && (
        <div style={{ position:"absolute", right:55, bottom:12, fontSize:15, color:C.sub }}>{pageIndex + 1} / {totalPages}</div>
      )}
    </div>
  );
}
