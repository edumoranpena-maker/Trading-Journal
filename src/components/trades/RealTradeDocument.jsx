// Documento de un trade real: Detalles + Thread, con paso continuo al trade contiguo (estilo TikTok) y edición dentro del propio documento.
// Mismo mecanismo que el de Backtesting; aquí el orden es el de la lista desde la que se abrió (tabla o día del calendario).
import { useState, useEffect, useLayoutEffect, useRef, useMemo, memo } from "react";
import { confirmAction } from "../../lib/confirm";
import { useDocumentPager } from "../../lib/useDocumentPager";
import { tradeThreadsRes } from "../../lib/tradeThreadStore";
import TradeDocument from "../document/TradeDocument";
import ValidityStars from "../document/ValidityStars";
import TradeThreadTab from "./TradeThreadTab";
import { numbering, tradeLabel } from "../../lib/tradeNumber";

const noop = () => {};
const dmy = d => d?.split("-").reverse().join("/");
const titleOf = (numbers, t) => [numbers.has(t.id) && tradeLabel(numbers.get(t.id)), t.pair, dmy(t.date)].filter(Boolean).join(" · ");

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
    const run = () => { timer = setTimeout(() => ids.forEach(id => tradeThreadsRes.prefetch(id).then(() => warmImages(tradeThreadsRes.get(id).data)).catch(noop)), 80); };
    const ready = () => { const e = tradeThreadsRes.get(currentId); return e.data !== undefined || !!e.error; };
    if (ready()) run();
    else { const un = tradeThreadsRes.subscribe(() => { if (ready()) { un(); run(); } }); stop = un; }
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

// `ids`: orden de los trades de esta lista · `byId`: todos los trades por id · `theme` solo repinta al cambiar de tema.
export default memo(function RealTradeDocument(props) {
  const { ids, byId, tradeId, onGo, onClose, tab = "data", onTab: setTab, ...view } = props;   // `tab` vive en App: se conserva al cambiar de sección
  const { G, lang } = props;
  const L = (es, en) => lang === "en" ? en : es;
  const numbers = useMemo(() => numbering([...byId.values()]), [byId]);   // sobre todos los trades, no sobre la lista filtrada
  const index = ids.indexOf(tradeId);
  const prevId = index > 0 ? ids[index - 1] : null, nextId = index >= 0 ? ids[index + 1] || null : null;
  const box = useRef(null), layerRef = useRef(null), [editingNow, setEditingNow] = useState(false), [preview, setPreview] = useState(null);
  const { pull, go, release } = useDocumentPager({ enabled:index >= 0 && !editingNow, prevId, nextId, onGo, onPreview:setPreview, layerRef, ref:box, baseLayers:1 });   // 1 = la capa del propio documento (Atrás)
  useLayoutEffect(() => { release(); }, [tradeId]);   // el trade ya cambió: se retira la capa vecina en el mismo fotograma
  useNeighborThreads(tab === "thread" && index >= 0, tradeId, [nextId, prevId].filter(Boolean));
  const goal = pull && byId.get(pull.dir > 0 ? nextId : prevId);

  const surface = (id, isPreview) => {
    const i = ids.indexOf(id), nx = i >= 0 ? byId.get(ids[i + 1]) : null;
    return <>
      {/* Un montaje por trade: nada de un documento pasa al siguiente */}
      <TradeView key={id} {...view} G={G} lang={lang} tab={tab} onTab={setTab} onClose={onClose} trade={byId.get(id)} numbers={numbers} preview={isPreview} onEditing={isPreview ? noop : setEditingNow}/>
      {nx && (isPreview || !editingNow) && <button type="button" tabIndex={isPreview ? -1 : undefined} onClick={isPreview ? undefined : () => go(nx.id)} style={{ display:"block", width:"100%", background:"none", border:"none", borderTop:`1px solid ${G.border}`, cursor:"pointer", padding:"16px 0", marginTop:12, fontFamily:G.fontUI, fontSize:12, color:G.textMuted }}>↓ {titleOf(numbers, nx)}</button>}
    </>;
  };
  return <>
    <div ref={box}>{surface(tradeId, false)}</div>
    {preview && <PreviewLayer layerRef={layerRef} p={preview}>{surface(preview.id, true)}</PreviewLayer>}
    {pull && <div role="status" style={{ position:"fixed", left:"50%", transform:"translateX(-50%)", [pull.dir > 0 ? "bottom" : "top"]:pull.dir > 0 ? 24 : 150, zIndex:60, pointerEvents:"none", background:G.surface, border:`1px solid ${pull.ready ? G.textPrimary : G.border}`, borderRadius:999, padding:"8px 14px", fontSize:12, whiteSpace:"nowrap", maxWidth:"92vw", overflow:"hidden", textOverflow:"ellipsis", color:pull.ready ? G.textPrimary : G.textSec }}>
      {goal ? `${pull.dir > 0 ? "↓" : "↑"} ${titleOf(numbers, goal)}` : pull.dir > 0 ? L("Último trade de la lista","Last trade in the list") : L("Primer trade de la lista","First trade in the list")}</div>}
  </>;
});

// `preview`: documento vecino de la transición (solo lectura: sin formulario ni estado de edición).
const TradeView = memo(function TradeView({ G, lang, tab, onTab, onClose, Form, onUpdate, onDelete, opError, Avatar, avatar, ui, numbers, trade:found, preview, onEditing }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const last = useRef(null); if (found) last.current = found;
  const trade = found || last.current;           // tras eliminarlo se conserva lo que se veía hasta que se cierra el documento
  const showForm = editing && !preview;
  useEffect(() => { onEditing(editing); }, [editing]);
  const visited = useRef(new Set(["data"])); visited.current.add(tab || "data");
  const current = tab || "data", show = id => current === id ? undefined : "none";
  const author = useMemo(() => ({ name:"Trader", avatar, Avatar }), [avatar, Avatar]);
  // La edición parte de una copia fija del trade (si se actualiza desde fuera, el formulario no se sobrescribe).
  const initial = useMemo(() => showForm && trade ? { ...trade, hora:trade.hora?.slice(0, 5) || "", capital:trade.capital ? String(trade.capital) : "", rr:String(trade.rr ?? ""),
    mfe:trade.mfe ?? "", mae:trade.mae ?? "", entry_price:trade.entry_price ?? "", exit_price:trade.exit_price ?? "" } : null, [showForm, trade?.id]);
  if (!trade) return null;

  async function save(next) {
    setBusy(true);
    const ok = await onUpdate({ ...next, id:trade.id });
    setBusy(false);
    if (ok !== false) setEditing(false);
    return ok;
  }
  async function remove() {
    if (!(await confirmAction({ title:L("¿Eliminar este trade?", "Delete this trade?"), message:L("Se eliminará también su Thread y sus archivos. No se puede deshacer.", "Its Thread and files will be deleted too. This cannot be undone."), confirmLabel:L("Eliminar", "Delete") }))) return;
    await onDelete(trade.id);
    onClose();
  }
  const Item = ({ label, wide, children }) => (
    <div style={{ gridColumn:wide ? "1 / -1" : undefined, background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, padding:"12px 14px", minWidth:0 }}>
      <div style={{ fontSize:10, color:G.textMuted, marginBottom:5, textTransform:"uppercase", letterSpacing:"0.06em" }}>{label}</div>
      <div style={{ fontSize:13, color:G.textPrimary, fontWeight:500, overflowWrap:"anywhere" }}>{children || "—"}</div>
    </div>
  );
  const sub = txt => <div style={{ fontSize:10, fontWeight:400, color:G.textMuted, marginTop:2 }}>{txt}</div>;
  const dirCol = trade.direction === "long" ? G.accent : G.red;
  const execLabel = { yes:L("Ejecutado", "Executed"), no:L("No ejecutado", "Not executed"), no_entry:"No entry" }[trade.ejecucion];

  return (
    <TradeDocument G={G} lang={lang} title={titleOf(numbers, trade)} tab={tab} onTab={id => { setEditing(false); onTab(id); }} onClose={onClose} placeholder={current !== "data" && current !== "thread"}
      menu={!editing ? [{ icon:"edit", label:L("Editar", "Edit"), onClick:() => { if (current !== "data") onTab("data"); setEditing(true); } }, { icon:"trash", label:L("Eliminar", "Delete"), danger:true, onClick:remove }] : []}>
      <div style={{ display:show("data") }}>
        {showForm ? (
          <div>
            {opError && <div role="alert" style={{ background:G.redDim, color:G.red, borderRadius:10, padding:14, fontSize:12, marginBottom:10 }}>{opError?.message || String(opError)}</div>}
            <Form draftId={`tf2:${trade.id}`} saving={busy} onSave={save} onCancel={() => setEditing(false)} initial={initial}/>
          </div>
        ) : (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(2, minmax(0, 1fr))", gap:10, padding:"14px 0" }}>
            <Item label={L("Activo", "Asset")}>{trade.pair}{trade.pair && sub(ui.market(trade))}</Item>
            <Item label={L("Fecha / Hora", "Date / Time")}>{dmy(trade.date)}{trade.hora && sub(trade.hora.slice(0, 5))}</Item>
            <Item label="P&L / R"><span style={{ color:ui.color(trade.rr) }}>{ui.money(trade.pnl)}<div style={{ fontSize:10, fontWeight:400, marginTop:2 }}>{ui.fmtR(trade.rr)}</div></span></Item>
            <Item label={L("Dirección", "Direction")}>{trade.direction && <span style={{ color:dirCol }}>{trade.direction === "long" ? "Long" : "Short"}</span>}</Item>
            <Item label={L("Ejecución", "Execution")}>{execLabel}</Item>
            <Item label={L("Sesión", "Session")}>{trade.sesion}</Item>
            <Item label="Setup">{trade.setup}{trade.modelo && sub(trade.modelo)}</Item>
            <Item label={L("Validez", "Validity")}>{Number(trade.validez) > 0 && <ValidityStars G={G} value={Number(trade.validez)} size={14}/>}</Item>
            <Item label="Mental">{trade.estado_mental}</Item>
            {trade.confluencias?.length > 0 && <Item wide label={L("Confluencias", "Confluences")}>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>{trade.confluencias.map(c => <span key={c} style={{ fontSize:11, fontWeight:400, color:G.textSec, border:`1px solid ${G.border}`, borderRadius:20, padding:"3px 10px" }}>{c}</span>)}</div>
            </Item>}
            {trade.notas && <Item wide label={L("Notas", "Notes")}><span style={{ whiteSpace:"pre-wrap", fontWeight:400 }}>{trade.notas}</span></Item>}
            {trade.link && <Item wide label="Link"><a href={trade.link} target="_blank" rel="noopener noreferrer" style={{ color:G.accent, fontWeight:400 }}>{trade.link}</a></Item>}
          </div>
        )}
      </div>
      {visited.current.has("thread") && <div style={{ display:show("thread") }}><TradeThreadTab G={G} lang={lang} tradeId={trade.id} author={author}/></div>}
    </TradeDocument>
  );
});
