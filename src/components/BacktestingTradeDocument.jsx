// Adaptador de Backtesting: carga los trades de la sesión una vez y muestra uno; al desplazarse se pasa al contiguo.
import { useState, useEffect, useCallback, useRef } from "react";
import { confirmAction } from "../lib/confirm";
import { useDocumentPager } from "../lib/useDocumentPager";
import TradeDocument from "./document/TradeDocument";
import TradeDetails from "./document/TradeDetails";
import ThreadTab from "./document/ThreadTab";
import { deleteThreadMedia } from "../services/backtestingThreadService";
import { tickerOf } from "../lib/instrumentLogos";
import { usePersistentState } from "../lib/persist";
import { fetchTrades, saveTrade, deleteTrade } from "../services/backtestingService";

const titleOf = (trades, t) => {
  const number = [...trades].sort((x, y) => x.created_at.localeCompare(y.created_at)).findIndex(x => x.id === t.id) + 1;   // orden de registro
  return { number, title:[`Trade #${String(number).padStart(3, "0")}`, tickerOf(t.pair), t.date?.split("-").reverse().join("/")].filter(Boolean).join(" · ") };
};

export default function BacktestingTradeDocument(props) {
  const { G, lang, sessionId, tradeId, onGo } = props;
  const L = (es, en) => lang === "en" ? en : es;
  const [trades, setTrades] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const load = useCallback(async () => {
    setLoadError(null);
    const { data, error } = await fetchTrades(sessionId);   // mismo orden que el Journal
    if (error) setLoadError(error); else setTrades(data);
  }, [sessionId]);
  useEffect(() => { load(); }, [load]);

  const index = trades ? trades.findIndex(t => t.id === tradeId) : -1;
  const prev = index > 0 ? trades[index - 1] : null, next = index >= 0 ? trades[index + 1] || null : null;
  const box = useRef(null), [editingNow, setEditingNow] = useState(false);
  const { pull, go } = useDocumentPager({ enabled:index >= 0 && !editingNow, prevId:prev?.id, nextId:next?.id, onGo, ref:box });
  const label = t => titleOf(trades, t).title;
  const goal = pull && (pull.dir > 0 ? next : prev);

  return <>
    <div ref={box}>
      {/* Un montaje por trade: nada de un documento pasa al siguiente */}
      <TradeView key={tradeId} {...props} trades={trades} setTrades={setTrades} loadError={loadError} load={load} onEditing={setEditingNow}/>
      {next && !editingNow && <button type="button" onClick={() => go(next.id)} style={{ display:"block", width:"100%", background:"none", border:"none", borderTop:`1px solid ${G.border}`, cursor:"pointer", padding:"16px 0", marginTop:12, fontFamily:G.fontUI, fontSize:12, color:G.textMuted }}>↓ {label(next)}</button>}
    </div>
    {pull && <div role="status" style={{ position:"fixed", left:"50%", transform:"translateX(-50%)", [pull.dir > 0 ? "bottom" : "top"]:pull.dir > 0 ? 24 : 150, zIndex:60, pointerEvents:"none", background:G.surface, border:`1px solid ${pull.ready ? G.textPrimary : G.border}`, borderRadius:999, padding:"8px 14px", fontSize:12, whiteSpace:"nowrap", maxWidth:"92vw", overflow:"hidden", textOverflow:"ellipsis", color:pull.ready ? G.textPrimary : G.textSec }}>
      {goal ? `${pull.dir > 0 ? "↓" : "↑"} ${label(goal)}` : pull.dir > 0 ? L("Último trade de la sesión","Last trade in the session") : L("Primer trade de la sesión","First trade in the session")}</div>}
  </>;
}

function TradeView({ G, lang, sessionId, tradeId, initialCapital, tab, onTab, onClose, TradeForm, onSaved, onDeleted, Avatar, avatar, trades, setTrades, loadError, load, onEditing }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [error, setError] = useState(null);
  const [editing, setEditing] = usePersistentState("backtesting", `editing:${tradeId}`, false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => { onEditing(editing); }, [editing]);

  const trade = trades?.find(t => t.id === tradeId);
  const { number, title } = trade ? titleOf(trades, trade) : { number:0, title:"Trade" };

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
    if (!(await confirmAction({ title:L("¿Eliminar este trade?", "Delete this trade?"), message:L("Esta acción no se puede deshacer.", "This cannot be undone."), confirmLabel:L("Eliminar", "Delete") }))) return;
    await deleteThreadMedia(tradeId);   // retira de Storage las imágenes y vídeos del Thread
    const { error } = await deleteTrade(tradeId);
    if (error) return setError(error);
    onDeleted();
  }
  const message = text => <p style={{ fontSize:12, color:G.textSec, padding:20 }}>{text}</p>;
  const retry = <button onClick={load} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"8px 18px", cursor:"pointer", fontSize:12 }}>{L("Reintentar","Retry")}</button>;
  const errorBox = error && <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{error}</div>;

  return <TradeDocument G={G} lang={lang} title={title} tab={tab} onTab={id => { setEditing(false); onTab(id); }} onClose={onClose} notice={notice}
    menu={trade && !editing ? [{ icon:"edit", label:L("Editar","Edit"), onClick:() => setEditing(true) }, { icon:"share", label:L("Compartir","Share"), onClick:share }, { icon:"trash", label:L("Eliminar","Delete"), onClick:remove, danger:true }] : []}>
    {!trades ? (loadError ? <div><div role="alert" style={{ color:G.red, fontSize:12, marginBottom:10 }}>{loadError}</div>{retry}</div> : message(L("Cargando trade…","Loading trade…")))
      : !trade ? message(L("Trade no encontrado. Usa la flecha para volver al Journal.","Trade not found. Use the arrow to return to the Journal."))
      : editing ? <div>{errorBox}<TradeForm backtest draftId={`bt:${sessionId}:${tradeId}`} saving={busy} onSave={save} onCancel={() => { setEditing(false); setError(null); }}
          initial={{ ...trade, hora:trade.hora?.slice(0,5) || "", exit_time:trade.exit_time?.slice(0,5) || "", capital:String(trade.capital), rr:trade.rr ?? "" }}/></div>
      : tab === "data" || !tab ? <><TradeDetails G={G} lang={lang} trade={trade} number={number} initialCapital={initialCapital}/>{errorBox}</> : tab === "thread" ? <ThreadTab G={G} lang={lang} tradeId={tradeId} author={{ name:"Trader", avatar, Avatar }}/> : null}
  </TradeDocument>;
}
