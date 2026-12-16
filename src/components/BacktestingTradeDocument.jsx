// Adaptador de Backtesting: muestra un trade de la sesión; al desplazarse se pasa al contiguo.
// Los trades se leen del store compartido (lib/backtestingStore), el mismo que usa el Journal: no hay consulta ni copia propias.
import { useState, useEffect, useRef, useMemo, useCallback, memo } from "react";
import { confirmAction } from "../lib/confirm";
import { useDocumentPager } from "../lib/useDocumentPager";
import TradeDocument from "./document/TradeDocument";
import TradeDetails from "./document/TradeDetails";
import ThreadTab from "./document/ThreadTab";
import { deleteThreadMedia } from "../services/backtestingThreadService";
import { tickerOf } from "../lib/instrumentLogos";
import { usePersistentState } from "../lib/persist";
import { saveTrade, deleteTrade } from "../services/backtestingService";
import { tradesRes, threadsRes, tradesActions, useResource } from "../lib/backtestingStore";
import { forgetViews } from "../lib/viewScroll";

const numbering = trades => new Map([...trades].sort((x, y) => x.created_at.localeCompare(y.created_at)).map((t, i) => [t.id, i + 1]));   // orden de registro
const titleOf = (numbers, t) => {
  const number = numbers.get(t.id) || 0;
  return { number, title:[`Trade #${String(number).padStart(3, "0")}`, tickerOf(t.pair), t.date?.split("-").reverse().join("/")].filter(Boolean).join(" · ") };
};

// `active`: Backtesting está a la vista (si no, el documento se conserva montado y oculto, sin gestos ni scroll propios).
// `theme` solo hace que memo() vuelva a pintar al cambiar de tema (G es un objeto mutable de módulo).
export default memo(function BacktestingTradeDocument(props) {
  const { active, onGo, ...viewProps } = props;   // active/onGo son del paginador: el contenido no depende de ellos
  const { G, lang, sessionId, tradeId } = props;
  const L = (es, en) => lang === "en" ? en : es;
  const { data:trades, error:loadError } = useResource(tradesRes, sessionId);
  const load = useCallback(() => tradesRes.load(sessionId, { force:true }), [sessionId]);
  const numbers = useMemo(() => trades ? numbering(trades) : new Map(), [trades]);
  // Al dejar un trade (cerrarlo o pasar a otro) se olvida su scroll (al volver a abrirlo empieza arriba) y, si ya no existe
  // (se eliminó), también su copia del Thread.
  useEffect(() => () => {
    forgetViews(`${sessionId}:trade:${tradeId}:`);
    if (!tradesRes.get(sessionId).data?.some(t => t.id === tradeId)) threadsRes.invalidate(tradeId);
  }, [sessionId, tradeId]);

  const index = trades ? trades.findIndex(t => t.id === tradeId) : -1;
  const prev = index > 0 ? trades[index - 1] : null, next = index >= 0 ? trades[index + 1] || null : null;
  const box = useRef(null), [editingNow, setEditingNow] = useState(false);
  const { pull, go } = useDocumentPager({ enabled:!!active && index >= 0 && !editingNow, prevId:prev?.id, nextId:next?.id, onGo, ref:box });
  const label = t => titleOf(numbers, t).title;
  const goal = pull && (pull.dir > 0 ? next : prev);

  return <>
    <div ref={box}>
      {/* Un montaje por trade: nada de un documento pasa al siguiente */}
      <TradeView key={tradeId} {...viewProps} trades={trades} numbers={numbers} loadError={loadError} load={load} onEditing={setEditingNow}/>
      {next && !editingNow && <button type="button" onClick={() => go(next.id)} style={{ display:"block", width:"100%", background:"none", border:"none", borderTop:`1px solid ${G.border}`, cursor:"pointer", padding:"16px 0", marginTop:12, fontFamily:G.fontUI, fontSize:12, color:G.textMuted }}>↓ {label(next)}</button>}
    </div>
    {active && pull && <div role="status" style={{ position:"fixed", left:"50%", transform:"translateX(-50%)", [pull.dir > 0 ? "bottom" : "top"]:pull.dir > 0 ? 24 : 150, zIndex:60, pointerEvents:"none", background:G.surface, border:`1px solid ${pull.ready ? G.textPrimary : G.border}`, borderRadius:999, padding:"8px 14px", fontSize:12, whiteSpace:"nowrap", maxWidth:"92vw", overflow:"hidden", textOverflow:"ellipsis", color:pull.ready ? G.textPrimary : G.textSec }}>
      {goal ? `${pull.dir > 0 ? "↓" : "↑"} ${label(goal)}` : pull.dir > 0 ? L("Último trade de la sesión","Last trade in the session") : L("Primer trade de la sesión","First trade in the session")}</div>}
  </>;
});

// memo: alternar `active` o repintar el paginador no repinta el contenido del documento.
const TradeView = memo(function TradeView({ G, lang, sessionId, tradeId, initialCapital, tab, onTab, onClose, TradeForm, onSaved, onDeleted, Avatar, avatar, trades, numbers, loadError, load, onEditing }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [error, setError] = useState(null);
  const [editing, setEditing] = usePersistentState("backtesting", `editing:${tradeId}`, false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => { onEditing(editing); }, [editing]);

  // Tras eliminarlo se conserva lo que se veía hasta que la navegación cierra el documento (sin parpadeo de «no encontrado»).
  const found = trades?.find(t => t.id === tradeId), last = useRef(null), deleted = useRef(false);
  if (found) last.current = found;
  const trade = found || (deleted.current ? last.current : undefined);
  const { number, title } = trade ? titleOf(numbers, trade) : { number:0, title:"Trade" };
  // Las pestañas se montan al visitarlas y se conservan (ocultas) mientras el documento está abierto: cada una mantiene su estado.
  const current = tab || "data", visited = useRef(new Set());
  visited.current.add(current);
  const show = id => current === id ? undefined : "none";
  const author = useMemo(() => ({ name:"Trader", avatar, Avatar }), [avatar, Avatar]);

  async function save(next) {
    setBusy(true); setError(null);
    const { data, error } = await saveTrade(sessionId, next);
    setBusy(false);
    if (error) { setError(error); return false; }
    tradesActions.upsert(sessionId, data);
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
    deleted.current = true;
    tradesActions.remove(sessionId, tradeId);   // la lista compartida (Journal incluido) deja de incluirlo
    onDeleted();
  }
  const message = text => <p style={{ fontSize:12, color:G.textSec, padding:20 }}>{text}</p>;
  const retry = <button onClick={load} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"8px 18px", cursor:"pointer", fontSize:12 }}>{L("Reintentar","Retry")}</button>;
  const errorBox = error && <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{error}</div>;

  return <TradeDocument G={G} lang={lang} title={title} tab={tab} onTab={id => { setEditing(false); onTab(id); }} onClose={onClose} notice={notice} placeholder={!!trade && current !== "data" && current !== "thread"}
    menu={trade && !editing ? [{ icon:"edit", label:L("Editar","Edit"), onClick:() => setEditing(true) }, { icon:"share", label:L("Compartir","Share"), onClick:share }, { icon:"trash", label:L("Eliminar","Delete"), onClick:remove, danger:true }] : []}>
    {!trades ? (loadError ? <div><div role="alert" style={{ color:G.red, fontSize:12, marginBottom:10 }}>{loadError}</div>{retry}</div> : message(L("Cargando trade…","Loading trade…")))
      : !trade ? message(L("Trade no encontrado. Usa la flecha para volver al Journal.","Trade not found. Use the arrow to return to the Journal."))
      : <>
          <div style={{ display:show("data") }}>{visited.current.has("data") && (editing
            ? <div>{errorBox}<TradeForm backtest draftId={`bt:${sessionId}:${tradeId}`} saving={busy} onSave={save} onCancel={() => { setEditing(false); setError(null); }}
                initial={{ ...trade, hora:trade.hora?.slice(0,5) || "", exit_time:trade.exit_time?.slice(0,5) || "", capital:String(trade.capital), rr:trade.rr ?? "" }}/></div>
            : <><TradeDetails G={G} lang={lang} trade={trade} number={number} initialCapital={initialCapital}/>{errorBox}</>)}</div>
          {visited.current.has("thread") && <div style={{ display:show("thread") }}><ThreadTab G={G} lang={lang} tradeId={tradeId} author={author}/></div>}
        </>}
  </TradeDocument>;
});
