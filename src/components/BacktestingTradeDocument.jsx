// Adaptador de Backtesting: muestra un trade de la sesión; al desplazarse se pasa al contiguo.
// Los trades se leen del store compartido (lib/backtestingStore), el mismo que usa el Journal: no hay consulta ni copia propias.
import { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback, memo } from "react";
import { confirmAction } from "../lib/confirm";
import { useDocumentPager } from "../lib/useDocumentPager";
import TradeDocument from "./document/TradeDocument";
import TradeDetails from "./document/TradeDetails";
import ThreadTab from "./document/ThreadTab";
import { deleteThreadMedia } from "../services/backtestingThreadService";
import { tickerOf } from "../lib/instrumentLogos";
import { usePersistentState, dropDraft } from "../lib/persist";
import { saveTrade, deleteTrade } from "../services/backtestingService";
import { tradesRes, threadsRes, tradesActions, useResource } from "../lib/backtestingStore";
import { forgetViews } from "../lib/viewScroll";

const numbering = trades => new Map([...trades].sort((x, y) => x.created_at.localeCompare(y.created_at)).map((t, i) => [t.id, i + 1]));   // orden de registro
const titleOf = (numbers, t) => {
  const number = numbers.get(t.id) || 0;
  return { number, title:[`Trade #${String(number).padStart(3, "0")}`, tickerOf(t.pair), t.date?.split("-").reverse().join("/")].filter(Boolean).join(" · ") };
};

const noop = () => {};

// Precarga anticipada del Thread de los vecinos inmediatos (nunca de todos los trades): cuando el del documento actual ya está,
// se piden en silencio y se calientan las primeras imágenes. Reutiliza el store (sin consultas duplicadas); si falla, no se
// guarda nada y el vecino lo cargará con el mecanismo habitual al llegar.
const warmed = new Set();
const warmImages = thread => {
  const media = [...(thread?.media || []), ...(thread?.updates || []).flatMap(u => u.media || [])].filter(m => m.type === "image" && m.url);
  media.slice(0, 4).forEach(m => { if (!warmed.has(m.url)) { warmed.add(m.url); new Image().src = m.url; } });
};
function useNeighborThreads(enabled, currentId, ids) {
  const key = ids.join("|");
  useEffect(() => {
    if (!enabled || !ids.length) return;
    let stop = noop, timer;
    const run = () => { timer = setTimeout(() => ids.forEach(id => threadsRes.prefetch(id).then(() => warmImages(threadsRes.get(id).data)).catch(noop)), 80); };
    const ready = () => { const e = threadsRes.get(currentId); return e.data !== undefined || !!e.error; };
    if (ready()) run();
    else { const un = threadsRes.subscribe(() => { if (ready()) { un(); run(); } }); stop = un; }
    return () => { stop(); clearTimeout(timer); };
  }, [enabled, currentId, key]);
}

// Capa fija que replica la página (mismo margen superior e inferior y mismo ancho) para el documento vecino. Va por encima del
// contenido y por debajo de las barras. Al retroceder se ancla a su final: es donde se aterriza.
function PreviewLayer({ layerRef, p, children }) {
  const inner = useRef(null);
  useLayoutEffect(() => {
    const el = layerRef.current;
    if (!el || p.dir > 0) return;
    const pin = () => { el.scrollTop = el.scrollHeight; };
    pin();
    const ro = new ResizeObserver(pin);   // las imágenes que cargan después no lo desplazan
    ro.observe(inner.current);
    return () => ro.disconnect();
  }, [p.dir, p.id]);
  return <div ref={layerRef} data-preview inert aria-hidden="true" style={{ position:"fixed", left:0, top:0, width:"100%", height:p.vh, overflow:"hidden", pointerEvents:"none", zIndex:35, willChange:"transform", transform:"translateY(110vh)" }}>
    <div ref={inner} style={{ paddingTop:p.top, paddingBottom:p.padB, marginLeft:p.left, width:p.width }}>{children}</div>
  </div>;
}

// `active`: Backtesting está a la vista (si no, el documento se conserva montado y oculto, sin gestos ni scroll propios).
// `theme` solo hace que memo() vuelva a pintar al cambiar de tema (G es un objeto mutable de módulo).
export default memo(function BacktestingTradeDocument(props) {
  const { active, onGo, ...viewProps } = props;   // active/onGo son del paginador: el contenido no depende de ellos
  const { G, lang, sessionId, tradeId, tab } = props;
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
  const box = useRef(null), layerRef = useRef(null), [editingNow, setEditingNow] = useState(false), [preview, setPreview] = useState(null);
  const { pull, go, release } = useDocumentPager({ enabled:!!active && index >= 0 && !editingNow, prevId:prev?.id, nextId:next?.id, onGo, onPreview:setPreview, layerRef, ref:box });
  // El trade ya cambió (por gesto, botón o Atrás/Adelante del navegador): se retira la capa vecina y se restablece la posición,
  // en el mismo fotograma en que el documento real ocupa su lugar.
  useLayoutEffect(() => { release(); }, [tradeId]);
  useNeighborThreads(!!active && tab === "thread" && index >= 0, tradeId, [next?.id, prev?.id].filter(Boolean));
  const label = t => titleOf(numbers, t).title;
  const goal = pull && (pull.dir > 0 ? next : prev);

  // Un documento (el actual o el vecino de la transición) y, al final, la etiqueta que anuncia el siguiente según el orden del Journal.
  const surface = (id, isPreview) => {
    const i = trades ? trades.findIndex(t => t.id === id) : -1, t = i >= 0 ? trades[i] : undefined, nx = i >= 0 ? trades[i + 1] : null;
    const { number, title } = t ? titleOf(numbers, t) : { number:0, title:"Trade" };
    return <>
      {/* Un montaje por trade: nada de un documento pasa al siguiente */}
      <TradeView key={id} {...viewProps} tradeId={id} trade={t} loaded={!!trades} number={number} title={title} loadError={loadError} load={load} preview={isPreview} onEditing={isPreview ? noop : setEditingNow}/>
      {nx && (isPreview || !editingNow) && <button type="button" tabIndex={isPreview ? -1 : undefined} onClick={isPreview ? undefined : () => go(nx.id)} style={{ display:"block", width:"100%", background:"none", border:"none", borderTop:`1px solid ${G.border}`, cursor:"pointer", padding:"16px 0", marginTop:12, fontFamily:G.fontUI, fontSize:12, color:G.textMuted }}>↓ {label(nx)}</button>}
    </>;
  };

  return <>
    <div ref={box}>{surface(tradeId, false)}</div>
    {preview && <PreviewLayer layerRef={layerRef} p={preview}>{surface(preview.id, true)}</PreviewLayer>}
    {active && pull && <div role="status" style={{ position:"fixed", left:"50%", transform:"translateX(-50%)", [pull.dir > 0 ? "bottom" : "top"]:pull.dir > 0 ? 24 : 150, zIndex:60, pointerEvents:"none", background:G.surface, border:`1px solid ${pull.ready ? G.textPrimary : G.border}`, borderRadius:999, padding:"8px 14px", fontSize:12, whiteSpace:"nowrap", maxWidth:"92vw", overflow:"hidden", textOverflow:"ellipsis", color:pull.ready ? G.textPrimary : G.textSec }}>
      {goal ? `${pull.dir > 0 ? "↓" : "↑"} ${label(goal)}` : pull.dir > 0 ? L("Último trade de la sesión","Last trade in the session") : L("Primer trade de la sesión","First trade in the session")}</div>}
  </>;
});

// memo: alternar `active` o repintar el paginador no repinta el contenido del documento.
// `preview`: es el documento vecino de la transición (solo lectura: sin formulario ni estado de edición).
const TradeView = memo(function TradeView({ G, lang, sessionId, tradeId, initialCapital, tab, onTab, onClose, TradeForm, onSaved, onDeleted, Avatar, avatar, trade:found, loaded, number, title, loadError, load, onEditing, preview }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [error, setError] = useState(null);
  const [editing, setEditing] = usePersistentState("backtesting", `editing:${tradeId}`, false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => { onEditing(editing); }, [editing]);

  // Tras eliminarlo se conserva lo que se veía hasta que la navegación cierra el documento (sin parpadeo de «no encontrado»).
  const last = useRef(null), deleted = useRef(false);
  if (found) last.current = found;
  const trade = found || (deleted.current ? last.current : undefined);
  // Edición: la versión base se fija al empezar a editar. Si el trade cambia por otro dispositivo mientras tanto, el formulario
  // NO se sobrescribe (ni se «re-basa» su borrador): se avisa y, al guardar, se pide confirmación antes de pisar lo remoto.
  const showForm = editing && !preview, base = useRef(null), [editKey, setEditKey] = useState(0);
  if (!showForm) base.current = null; else if (!base.current && trade) base.current = trade;
  const conflict = !!(showForm && base.current && trade && trade !== base.current && JSON.stringify(trade) !== JSON.stringify(base.current));
  const initial = useMemo(() => { const t = base.current; return t && { ...t, hora:t.hora?.slice(0,5) || "", exit_time:t.exit_time?.slice(0,5) || "", capital:String(t.capital), rr:t.rr ?? "" }; }, [base.current]);
  // Las pestañas se montan al visitarlas y se conservan (ocultas) mientras el documento está abierto: cada una mantiene su estado.
  const current = tab || "data", visited = useRef(new Set());
  visited.current.add(current);
  const show = id => current === id ? undefined : "none";
  const author = useMemo(() => ({ name:"Trader", avatar, Avatar }), [avatar, Avatar]);

  async function save(next) {
    if (conflict && !(await confirmAction({ title:L("Este trade cambió en otro dispositivo","This trade changed on another device"), message:L("Si guardas ahora, tus cambios sustituirán a los que se hicieron allí.","If you save now, your changes will replace the ones made there."), confirmLabel:L("Guardar y sobrescribir","Save and overwrite") }))) return false;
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
  async function loadNewVersion() {
    if (!(await confirmAction({ title:L("¿Cargar la versión nueva?","Load the new version?"), message:L("Se descartarán tus cambios sin guardar.","Your unsaved changes will be discarded."), confirmLabel:L("Descartar mis cambios","Discard my changes") }))) return;
    dropDraft(`bt:${sessionId}:${tradeId}`); base.current = null; setEditKey(k => k + 1);
  }
  const message = text => <p style={{ fontSize:12, color:G.textSec, padding:20 }}>{text}</p>;
  const retry = <button onClick={load} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"8px 18px", cursor:"pointer", fontSize:12 }}>{L("Reintentar","Retry")}</button>;
  const errorBox = error && <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{error}</div>;

  return <TradeDocument G={G} lang={lang} title={title} tab={tab} onTab={id => { setEditing(false); onTab(id); }} onClose={onClose} notice={notice} placeholder={!!trade && current !== "data" && current !== "thread"}
    menu={trade && !editing ? [{ icon:"edit", label:L("Editar","Edit"), onClick:() => setEditing(true) }, { icon:"share", label:L("Compartir","Share"), onClick:share }, { icon:"trash", label:L("Eliminar","Delete"), onClick:remove, danger:true }] : []}>
    {!loaded ? (loadError ? <div><div role="alert" style={{ color:G.red, fontSize:12, marginBottom:10 }}>{loadError}</div>{retry}</div> : message(L("Cargando trade…","Loading trade…")))
      : !trade ? message(L("Trade no encontrado. Usa la flecha para volver al Journal.","Trade not found. Use the arrow to return to the Journal."))
      : <>
          <div style={{ display:show("data") }}>{visited.current.has("data") && (showForm
            ? <div>{errorBox}
                {conflict && <div role="status" style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:10, background:G.surface, border:`1px solid ${G.border}`, borderRadius:10, padding:"10px 14px", fontSize:12, color:G.textSec, marginBottom:10 }}>
                  <span style={{ flex:"1 1 220px" }}>{L("Este trade se modificó en otro dispositivo. Tus cambios sin guardar se conservan.","This trade was changed on another device. Your unsaved changes are kept.")}</span>
                  <button type="button" onClick={loadNewVersion} style={{ background:"none", border:`1px solid ${G.border}`, borderRadius:7, padding:"6px 12px", cursor:"pointer", color:G.textPrimary, fontFamily:G.fontUI, fontSize:12 }}>{L("Cargar la versión nueva","Load the new version")}</button>
                </div>}
                <TradeForm key={editKey} backtest draftId={`bt:${sessionId}:${tradeId}`} saving={busy} onSave={save} onCancel={() => { setEditing(false); setError(null); }} initial={initial}/></div>
            : <><TradeDetails G={G} lang={lang} trade={trade} number={number} initialCapital={initialCapital}/>{errorBox}</>)}</div>
          {visited.current.has("thread") && <div style={{ display:show("thread") }}><ThreadTab G={G} lang={lang} tradeId={tradeId} author={author}/></div>}
        </>}
  </TradeDocument>;
});
