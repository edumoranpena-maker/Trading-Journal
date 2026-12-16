import { useState, memo } from "react";
import { saveTrade } from "../services/backtestingService";
import { usePersistentState } from "../lib/persist";
import { tradesRes, tradesActions, useResource } from "../lib/backtestingStore";

const EJEC = { yes:"Sí", no:"No", no_entry:"No entry" };

// Los trades de la sesión viven en lib/backtestingStore (los comparte con el documento de trade): aquí no hay copia propia.
// `theme` solo hace que memo() vuelva a pintar al cambiar de tema (G es un objeto mutable de módulo).
export default memo(function BacktestingJournal({ G, lang, session, TradeForm, onChanged, onOpen }) {
  const L = (es, en) => lang === "en" ? en : es;
  const { data:trades, error:loadError } = useResource(tradesRes, session.id);
  const [form, setForm] = usePersistentState("backtesting", `journalForm:${session.id}`, null);   // null = cerrado
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => { setError(null); tradesRes.load(session.id, { force:true }); };

  async function save(trade) {
    setBusy(true); setError(null);
    const { data, error } = await saveTrade(session.id, trade);
    setBusy(false);
    if (error) { setError(error); return false; }
    const next = tradesActions.upsert(session.id, data);   // el documento de trade ve el cambio al instante
    setForm(null); onChanged(next.length, data.updated_at);
    return true;
  }

  const btn = { flexShrink:0, background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"10px 22px", cursor:"pointer", fontFamily:G.fontDisplay, fontWeight:500, fontSize:12 };
  const errorBox = error && <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{error}</div>;
  const tone = v => v > 0 ? G.accent : v < 0 ? G.red : G.textSec;

  if (!trades) return (error || loadError)
    ? <>{errorBox || <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{loadError}</div>}<button style={btn} onClick={load}>{L("Reintentar","Retry")}</button></>
    : <p role="status" style={{ fontSize:12, color:G.textSec, padding:20 }}>{L("Cargando trades…","Loading trades…")}</p>;

  return <div>
    {errorBox}
    {form
      ? <TradeForm key={form.id || "new"} draftId={`bt:${session.id}:new`} backtest saving={busy} initial={form} onSave={save} onCancel={() => { setForm(null); setError(null); }}/>
      : <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, marginBottom:10 }}>
          <span style={{ fontSize:12, color:G.textSec, minWidth:0 }}>{trades.length === 1 ? L("1 trade registrado en esta sesión","1 trade logged in this session") : L(`${trades.length} trades registrados en esta sesión`,`${trades.length} trades logged in this session`)}</span>
          <button style={btn} onClick={() => setForm({ pair:session.asset, date:session.start_date })}>+ {L("Nuevo Trade","New Trade")}</button>
        </div>}
    <div style={{ background:G.surface, border:`1px solid ${G.border}`, borderRadius:24, padding:16, overflowX:"auto" }}>
      {!trades.length ? <p style={{ fontSize:12, color:G.textMuted, textAlign:"center", padding:24 }}>{L("Todavía no hay trades en esta sesión.","No trades in this session yet.")}</p>
      : <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11, whiteSpace:"nowrap" }}>
          <thead><tr>{[L("Fecha","Date"), L("Activo","Asset"), L("Sesión","Session"), "Setup", "Ejec.", "R", "P&L"].map(h =>
            <th key={h} style={{ textAlign:"left", padding:"6px 8px", fontSize:9, fontWeight:500, color:G.textMuted, textTransform:"uppercase", letterSpacing:"0.12em" }}>{h}</th>)}</tr></thead>
          <tbody>{trades.map(t => {
            const cell = { padding:"10px 8px", borderTop:`1px solid ${G.border}` };
            return <tr key={t.id} tabIndex={0} onClick={() => onOpen(t)} onKeyDown={e => e.key === "Enter" && onOpen(t)} style={{ cursor:"pointer" }}>
              <td style={cell}>{t.date}</td><td style={cell}>{t.pair}</td><td style={cell}>{t.sesion}</td><td style={cell}>{t.setup}</td>
              <td style={cell}>{EJEC[t.ejecutado]}</td>
              <td className="num" style={{ ...cell, color:tone(t.rr) }}>{t.rr == null ? "—" : `${Number(t.rr).toFixed(2)}R`}</td>
              {/* En "No" el P&L es hipotético: se muestra atenuado */}
              <td className="num" style={{ ...cell, color:tone(t.pnl), opacity:t.ejecutado === "no" ? 0.5 : 1 }}>{t.pnl == null ? "—" : `${t.pnl < 0 ? "-" : ""}$${Math.abs(t.pnl).toFixed(2)}`}</td>
            </tr>;
          })}</tbody>
        </table>}
    </div>
  </div>;
});
