// Adaptador de Backtesting: carga el trade, lo identifica y permite editarlo.
import { useState, useEffect, useCallback } from "react";
import TradeDocument from "./document/TradeDocument";
import { usePersistentState } from "../lib/persist";
import { fetchTrades, saveTrade } from "../services/backtestingService";

export default function BacktestingTradeDocument({ G, lang, sessionId, tradeId, tab, onTab, onClose, TradeForm, onSaved }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [trades, setTrades] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = usePersistentState("backtesting", `editing:${tradeId}`, false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const { data, error } = await fetchTrades(sessionId);
    if (error) setError(error); else setTrades(data);
  }, [sessionId]);
  useEffect(() => { load(); }, [load]);

  const trade = trades?.find(t => t.id === tradeId);
  // Número según el orden en que se registraron.
  const number = trade ? [...trades].sort((a, b) => a.created_at.localeCompare(b.created_at)).findIndex(t => t.id === tradeId) + 1 : 0;
  const title = trade ? `Trade #${String(number).padStart(3, "0")} · ${trade.pair} · ${trade.date}` : "Trade";

  async function save(next) {
    setBusy(true); setError(null);
    const { data, error } = await saveTrade(sessionId, next);
    setBusy(false);
    if (error) { setError(error); return false; }
    setTrades(list => list.map(t => t.id === data.id ? data : t));
    setEditing(false); onSaved(data);
    return true;
  }

  const message = text => <p style={{ fontSize:12, color:G.textSec, padding:20 }}>{text}</p>;
  const retry = <button onClick={load} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"8px 18px", cursor:"pointer", fontSize:12 }}>{L("Reintentar","Retry")}</button>;
  const errorBox = error && <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{error}</div>;

  return <TradeDocument G={G} lang={lang} title={title} tab={tab} onTab={id => { setEditing(false); onTab(id); }} onClose={onClose}
    onEdit={trade && !editing ? () => setEditing(true) : null}>
    {!trades ? (error ? <div>{errorBox}{retry}</div> : message(L("Cargando trade…","Loading trade…")))
      : !trade ? message(L("Trade no encontrado. Usa la flecha para volver al Journal.","Trade not found. Use the arrow to return to the Journal."))
      : editing ? <div>{errorBox}<TradeForm backtest draftId={`bt:${sessionId}:${tradeId}`} saving={busy} onSave={save} onCancel={() => { setEditing(false); setError(null); }}
          initial={{ ...trade, hora:trade.hora?.slice(0,5) || "", capital:String(trade.capital), rr:trade.rr ?? "" }}/></div>
      : null}
  </TradeDocument>;
}
