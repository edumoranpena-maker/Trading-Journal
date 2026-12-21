/**
 * Tarjeta «Por Mercado»: cápsula apilada proporcional (peso por clase de activo según R o USD) + filas compactas + neto total.
 * @typedef {{ id:string, mercado:string, ejecutado:boolean, pnl:number, rr:number, pair?:string }} MarketTrade
 * @typedef {Object} MarketBreakdownCardProps
 * @property {object} G tokens del tema
 * @property {(k:string)=>string} T traducción
 * @property {MarketTrade[]} trades trades del periodo/cuenta activos
 * @property {"R"|"USD"} unit unidad global (toggle R/USD del Overview)
 * @property {import("react").ReactNode} header cabecera de la tarjeta (SectionHeader)
 * @property {(t:MarketTrade)=>string} marketOf clase de activo de un trade (Forex, Commodities, Índices, Crypto...)
 * @property {(t:MarketTrade)=>string} getResult "Win" | "Loss" | "BE"
 * @property {(v:number)=>string} fmtR @property {(v:number)=>string} fmtMoney @property {(v:number)=>string} color
 */
const GLYPH = { "Forex":"⇄", "Commodities":"◈", "Índices":"▤", "Crypto":"₿" };
const num = { fontVariantNumeric:"tabular-nums" };

/** @param {MarketBreakdownCardProps} p */
export default function MarketBreakdownCard({ G, T, trades, unit, header, marketOf, getResult, fmtR, fmtMoney, color }) {
  const groups = new Map();
  trades.filter(t => t.ejecutado).forEach(t => {
    const m = marketOf(t) || "—", g = groups.get(m) || { m, n:0, pnl:0, r:0, w:0, l:0 };
    g.n++; g.pnl += t.pnl; g.r += t.rr;
    const res = getResult(t); if (res === "Win") g.w++; else if (res === "Loss") g.l++;
    groups.set(m, g);
  });
  const val = g => Math.abs(unit === "R" ? g.r : g.pnl);
  const rows = [...groups.values()].sort((a, b) => val(b) - val(a));
  const palette = [G.blue, G.yellow, G.textSec, G.borderHov];
  const total = rows.reduce((s, g) => s + val(g), 0);
  const net = rows.reduce((a, g) => ({ pnl:a.pnl + g.pnl, r:a.r + g.r, n:a.n + g.n }), { pnl:0, r:0, n:0 });
  const main = (g, big) => unit === "R" ? [fmtR(g.r), fmtMoney(g.pnl)] : [fmtMoney(g.pnl), fmtR(g.r)];
  const wr = g => g.w + g.l ? Math.round(g.w / (g.w + g.l) * 100) + "%" : "—";

  return (
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:20, padding:18, minWidth:0 }}>
      {header}
      {!rows.length ? <div style={{ color:G.textMuted, fontSize:11 }}>{T("Sin datos")}</div> : <>
        <div role="img" aria-label={T("Peso por mercado")} style={{ display:"flex", gap:2, height:14, borderRadius:999, overflow:"hidden", marginBottom:14 }}>
          {rows.map((g, i) => <div key={g.m} title={g.m} style={{ flex:`${total ? Math.max(val(g), total * 0.04) : 1} 1 0`, background:palette[i % palette.length], minWidth:6 }}/>)}
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {rows.map((g, i) => {
            const [a, b] = main(g), c = palette[i % palette.length];
            return (
              <div key={g.m} style={{ display:"flex", alignItems:"center", gap:10, background:G.surfaceAlt, border:`1px solid ${G.border}`, borderRadius:12, padding:"9px 11px", minWidth:0 }}>
                <span aria-hidden style={{ width:28, height:28, borderRadius:9, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, color:c, background:G.surface, border:`1px solid ${c}55` }}>{GLYPH[g.m] || "◇"}</span>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:500, fontFamily:G.fontDisplay, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{g.m}</div>
                  <div style={{ fontSize:10, color:G.textSec, ...num }}>{g.n} {T("trades")} · {wr(g)} WR</div>
                </div>
                <div style={{ textAlign:"right", flexShrink:0, ...num }}>
                  <div style={{ fontSize:14, fontWeight:600, fontFamily:G.fontDisplay, color:color(g.r) }}>{a}</div>
                  <div style={{ fontSize:10, color:G.textSec }}>{b}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", gap:10, flexWrap:"wrap", marginTop:12, paddingTop:11, borderTop:`1px solid ${G.border}`, ...num }}>
          <span style={{ fontSize:10, color:G.textSec, textTransform:"uppercase", letterSpacing:"0.06em" }}>{T("Neto total")}</span>
          <span style={{ fontSize:12, fontWeight:600, color:color(net.r) }}>{unit === "R" ? `${fmtR(net.r)} · ${fmtMoney(net.pnl)}` : `${fmtMoney(net.pnl)} · ${fmtR(net.r)}`}
            <span style={{ color:G.textMuted, fontWeight:400 }}> · {net.n} {T("trades")}</span></span>
        </div>
      </>}
    </div>
  );
}
