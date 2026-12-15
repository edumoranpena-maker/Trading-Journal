// Adaptador de Backtesting: carga el trade, lo identifica y permite editarlo.
import { useState, useEffect, useCallback } from "react";
import TradeDocument from "./document/TradeDocument";
import TradeDetails from "./document/TradeDetails";
import ThreadTab from "./document/ThreadTab";
import { deleteThreadMedia } from "../services/backtestingThreadService";
import { tickerOf } from "../lib/instrumentLogos";
import { usePersistentState } from "../lib/persist";
import { fetchTrades, saveTrade, deleteTrade } from "../services/backtestingService";

export default function BacktestingTradeDocument({ G, lang, sessionId, tradeId, initialCapital, tab, onTab, onClose, TradeForm, onSaved, onDeleted, Avatar, avatar }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [trades, setTrades] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = usePersistentState("backtesting", `editing:${tradeId}`, false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError(null);
    const { data, error } = await fetchTrades(sessionId);
    if (error) setError(error); else setTrades(data);
  }, [sessionId]);
  useEffect(() => { load(); }, [load]);

  const trade = trades?.find(t => t.id === tradeId);
  // Número según el orden en que se registraron.
  const number = trade ? [...trades].sort((a, b) => a.created_at.localeCompare(b.created_at)).findIndex(t => t.id === tradeId) + 1 : 0;
  const title = trade ? `Trade #${String(number).padStart(3, "0")} · ${tickerOf(trade.pair)}` : "Trade";

  async function save(next) {
    setBusy(true); setError(null);
    const { data, error } = await saveTrade(sessionId, next);
    setBusy(false);
    if (error) { setError(error); return false; }
    setTrades(list => list.map(t => t.id === data.id ? data : t));
    setEditing(false); onSaved(data);
    return true;
  }

  async function share() {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); setNotice(L("Enlace copiado.", "Link copied.")); setTimeout(() => setNotice(""), 2500); } }
    catch { /* el usuario canceló */ }
  }
  async function remove() {
    if (!window.confirm(L("¿Eliminar este trade? No se puede deshacer.", "Delete this trade? This cannot be undone."))) return;
    await deleteThreadMedia(tradeId);   // retira de Storage las imágenes y vídeos del Thread
    const { error } = await deleteTrade(tradeId);
    if (error) return setError(error);
    onDeleted();
  }
  const message = text => <p style={{ fontSize:12, color:G.textSec, padding:20 }}>{text}</p>;
  const retry = <button onClick={load} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"8px 18px", cursor:"pointer", fontSize:12 }}>{L("Reintentar","Retry")}</button>;
  const errorBox = error && <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{error}</div>;

  return <TradeDocument G={G} lang={lang} title={title} tab={tab} onTab={id => { setEditing(false); onTab(id); }} onClose={onClose} notice={notice}
    menu={trade && !editing ? [{ label:L("Editar","Edit"), onClick:() => setEditing(true) }, { label:L("Compartir","Share"), onClick:share }, { label:L("Eliminar","Delete"), onClick:remove, danger:true }] : []}>
    {!trades ? (error ? <div>{errorBox}{retry}</div> : message(L("Cargando trade…","Loading trade…")))
      : !trade ? message(L("Trade no encontrado. Usa la flecha para volver al Journal.","Trade not found. Use the arrow to return to the Journal."))
      : editing ? <div>{errorBox}<TradeForm backtest draftId={`bt:${sessionId}:${tradeId}`} saving={busy} onSave={save} onCancel={() => { setEditing(false); setError(null); }}
          initial={{ ...trade, hora:trade.hora?.slice(0,5) || "", exit_time:trade.exit_time?.slice(0,5) || "", capital:String(trade.capital), rr:trade.rr ?? "" }}/></div>
      : tab === "data" || !tab ? <><TradeDetails G={G} lang={lang} trade={trade} number={number} initialCapital={initialCapital}/>{errorBox}</> : tab === "thread" ? <ThreadTab G={G} lang={lang} tradeId={tradeId} author={{ name:"Trader", avatar, Avatar }}/> : null}
  </TradeDocument>;
}
