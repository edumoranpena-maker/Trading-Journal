// Adjuntos del composer: miniaturas, reordenar imágenes y vídeos arrastrando y previsualización a pantalla completa.
// El arrastre usa Pointer Events (no el drag & drop nativo), así nunca se confunde con soltar archivos externos.
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useOverlay } from "../../lib/overlays";
import { extOf, sizeOf } from "./ThreadComposer";

const LONG_PRESS = 350, TOUCH_SLOP = 8, MOUSE_SLOP = 5;
// Mueve `id` a la posición de `over`; los documentos conservan su sitio.
function move(files, id, over) {
  const media = files.filter(x => x.kind !== "file"), from = media.findIndex(x => x.id === id), to = media.findIndex(x => x.id === over);
  if (from < 0 || to < 0) return files;
  media.splice(to, 0, ...media.splice(from, 1));
  let k = 0;
  return files.map(x => x.kind === "file" ? x : media[k++]);
}

export default function ThreadAttachments({ G, lang, files, setFiles, onRemove, bare }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [drag, setDrag] = useState(null);       // { id, x, y, order }
  const [open, setOpen] = useState(null);       // índice en la previsualización
  const box = useRef(null), nodes = useRef({}), g = useRef(null), skipClick = useRef(false);
  const filesRef = useRef(files); filesRef.current = files;

  const stop = commit => {
    const s = g.current; if (!s) return;
    g.current = null; clearTimeout(s.timer); s.off();
    if (commit && s.active) setFiles(prev => s.order.map(id => prev.find(x => x.id === id)).filter(Boolean).concat(prev.filter(x => !s.order.includes(x.id))));
    if (s.node) s.node.style.transform = "";
    setDrag(null);
  };
  useEffect(() => () => stop(false), []);
  useEffect(() => {   // con el arrastre activo, el dedo no desplaza la página
    const el = box.current; if (!el) return;
    const block = e => { if (g.current?.active && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", block, { passive:false });
    return () => el.removeEventListener("touchmove", block);
  }, [files.length > 0]);

  function down(e, id) {
    skipClick.current = false;
    if (g.current || e.button !== 0 || e.target.closest("button")) return;
    const node = nodes.current[id], r = node.getBoundingClientRect(), touch = e.pointerType !== "mouse";
    const s = g.current = { id, node, x0:e.clientX, y0:e.clientY, dx:e.clientX - r.left, dy:e.clientY - r.top, active:false, order:filesRef.current.map(x => x.id) };
    const activate = (x, y) => { s.active = true; skipClick.current = true; setDrag({ id, x, y, order:s.order }); };
    const onMove = ev => {
      if (ev.pointerId !== e.pointerId) return;
      const far = Math.hypot(ev.clientX - s.x0, ev.clientY - s.y0);
      if (!s.active) {
        if (touch) { if (far > TOUCH_SLOP) stop(false); return; }   // antes de la pulsación larga es un desplazamiento
        if (far < MOUSE_SLOP) return;
        activate(ev.clientX, ev.clientY);
      }
      const c = box.current.getBoundingClientRect(), px = ev.clientX - c.left, py = ev.clientY - c.top;
      const over = filesRef.current.find(x => { const n = nodes.current[x.id]; return x.id !== id && x.kind !== "file" && n && px >= n.offsetLeft && px <= n.offsetLeft + n.offsetWidth && py >= n.offsetTop && py <= n.offsetTop + n.offsetHeight; });
      if (over) s.order = move(s.order.map(i => filesRef.current.find(x => x.id === i)).filter(Boolean), id, over.id).map(x => x.id);
      setDrag({ id, x:ev.clientX, y:ev.clientY, order:s.order });
    };
    const onUp = ev => { if (ev.pointerId === e.pointerId) stop(true); };
    const onCancel = ev => { if (ev.pointerId === e.pointerId) stop(false); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onCancel);
    s.off = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onCancel); };
    if (touch) s.timer = setTimeout(() => { activate(s.x0, s.y0); navigator.vibrate?.(15); }, LONG_PRESS);
  }
  // La miniatura arrastrada sigue al puntero desde el hueco que ocupará.
  useLayoutEffect(() => {
    if (!drag) return;
    const n = nodes.current[drag.id], c = box.current.getBoundingClientRect(), s = g.current;
    if (n && s) n.style.transform = `translate(${drag.x - s.dx - c.left - n.offsetLeft}px, ${drag.y - s.dy - c.top - n.offsetTop}px) scale(1.08)`;
  }, [drag]);

  const show = i => { document.activeElement?.blur?.(); setOpen(i); };
  const orderOf = (id, i) => drag ? drag.order.indexOf(id) : i;   // orden visual sin mover nodos durante el arrastre

  if (!files.length) return null;
  return <>
    <div ref={box} style={{ position:"relative", display:"flex", flexWrap:"wrap", gap:8, marginTop:10 }}>{files.map((x, i) => x.kind === "file"
      ? <div key={x.id} ref={n => { nodes.current[x.id] = n; }} style={{ order:orderOf(x.id, i), display:"flex", alignItems:"center", gap:8, border:`1px solid ${G.border}`, borderRadius:10, padding:"6px 6px 6px 8px", maxWidth:"100%" }}>
          <button type="button" onClick={() => show(i)} aria-label={L(`Previsualizar ${x.file.name}`, `Preview ${x.file.name}`)} style={{ ...bare, color:"inherit", gap:8, padding:0, minWidth:0 }}>
            <span style={{ fontSize:10, fontWeight:700, color:G.textSec, border:`1px solid ${G.border}`, borderRadius:6, padding:"4px 5px" }}>{extOf(x.file.name)}</span>
            <span style={{ fontSize:12, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:160 }}>{x.file.name}</span>
            <span style={{ fontSize:11, color:G.textMuted, whiteSpace:"nowrap" }}>{sizeOf(x.file.size)}</span></button>
          <button type="button" aria-label={L("Quitar adjunto", "Remove attachment")} onClick={() => onRemove(x.id)} style={{ ...bare, padding:"2px 6px" }}>✕</button></div>
      : <div key={x.id} ref={n => { nodes.current[x.id] = n; }} role="button" tabIndex={0} aria-label={L(`Previsualizar ${x.file.name}`, `Preview ${x.file.name}`)}
          onPointerDown={e => down(e, x.id)} onDragStart={e => e.preventDefault()} onContextMenu={e => e.preventDefault()}
          onClick={e => { if (e.target.closest("button")) return; if (skipClick.current) { skipClick.current = false; return; } show(i); }}
          onKeyDown={e => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); show(i); } }}
          style={{ order:orderOf(x.id, i), position:"relative", width:84, height:84, borderRadius:10, overflow:"hidden", background:G.surfaceHov, cursor:drag ? "grabbing" : "pointer", userSelect:"none", WebkitUserSelect:"none", WebkitTouchCallout:"none",
            ...(drag?.id === x.id ? { zIndex:4, outline:`2px solid ${G.accent}`, boxShadow:"0 10px 26px rgba(0,0,0,0.45)", opacity:0.92 } : null) }}>
          {x.kind === "image" ? <img src={x.url} alt={x.file.name} draggable={false} style={{ width:"100%", height:"100%", objectFit:"cover", pointerEvents:"none" }}/> : <video src={x.url} muted playsInline preload="metadata" style={{ width:"100%", height:"100%", objectFit:"cover", pointerEvents:"none" }}/>}
          {x.kind === "video" && <span aria-hidden="true" style={{ position:"absolute", left:6, bottom:4, fontSize:10, color:"#fff" }}>▶</span>}
          <button type="button" aria-label={L("Quitar adjunto", "Remove attachment")} onClick={() => onRemove(x.id)} style={{ position:"absolute", top:3, right:3, width:22, height:22, borderRadius:"50%", border:"none", background:"rgba(0,0,0,0.65)", color:"#fff", cursor:"pointer", fontSize:11 }}>✕</button>
        </div>)}</div>
    {open !== null && <AttachmentPreview G={G} lang={lang} files={files} index={Math.min(open, files.length - 1)} onIndex={setOpen} onClose={() => setOpen(null)}/>}
  </>;
}

// Previsualización propia del composer (independiente del visor del Thread). Atrás la cierra y vuelve al composer.
function AttachmentPreview({ G, lang, files, index, onIndex, onClose }) {
  const L = (es, en) => lang === "en" ? en : es;
  const item = files[index], count = files.length, start = useRef(null);
  const [broken, setBroken] = useState({});
  useOverlay(true, onClose);
  const go = d => { const n = index + d; if (n >= 0 && n < count) onIndex(n); };
  useEffect(() => {
    const k = e => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  useEffect(() => { const prev = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = prev; }; }, []);
  const round = { position:"absolute", zIndex:2, width:44, height:44, borderRadius:"50%", border:"none", background:"rgba(0,0,0,0.6)", color:"#fff", cursor:"pointer", fontSize:18 };
  const media = { maxWidth:"100%", maxHeight:"100%", width:"100%", height:"100%", objectFit:"contain" };
  const card = !item || item.kind === "file" || broken[item.id];
  return createPortal(
    <div data-composer role="dialog" aria-modal="true" aria-label={L("Previsualización de adjuntos", "Attachment preview")}
      onPointerDown={e => { const t = e.target, controls = t.tagName === "VIDEO" && e.clientY > t.getBoundingClientRect().bottom - 80; start.current = controls || t.closest("button") ? null : { x:e.clientX, y:e.clientY }; }}
      onPointerUp={e => { const s = start.current; start.current = null; if (!s) return; const dx = e.clientX - s.x; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1); }}
      style={{ position:"fixed", inset:0, zIndex:9800, background:"#000", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", touchAction:"pan-y", fontFamily:G.fontUI }}>
      {item && (card
        ? <div style={{ textAlign:"center", padding:24, maxWidth:"100%" }}>
            <span style={{ display:"inline-block", fontSize:18, fontWeight:700, border:"1px solid rgba(255,255,255,0.35)", borderRadius:12, padding:"22px 18px", marginBottom:16 }}>{extOf(item.file.name)}</span>
            <p style={{ fontSize:14, overflowWrap:"anywhere" }}>{item.file.name}</p>
            <p style={{ fontSize:12, opacity:0.65, marginTop:6 }}>{sizeOf(item.file.size)} · {L("Sin previsualización disponible", "No preview available")}</p></div>
        : item.kind === "image"
          ? <img key={item.id} src={item.url} alt={item.file.name} draggable={false} onError={() => setBroken(b => ({ ...b, [item.id]:true }))} style={media}/>
          : <video key={item.id} src={item.url} controls playsInline preload="metadata" onError={() => setBroken(b => ({ ...b, [item.id]:true }))} style={media}/>)}
      <span aria-live="polite" style={{ position:"absolute", top:"calc(env(safe-area-inset-top, 0px) + 22px)", left:16, fontSize:13, background:"rgba(0,0,0,0.6)", borderRadius:999, padding:"4px 12px" }}>{index + 1}/{count}</span>
      <button type="button" autoFocus onClick={onClose} aria-label={L("Cerrar", "Close")} style={{ ...round, top:"calc(env(safe-area-inset-top, 0px) + 12px)", right:12 }}>✕</button>
      {index > 0 && <button type="button" onClick={() => go(-1)} aria-label={L("Anterior", "Previous")} style={{ ...round, left:10, top:"calc(50% - 22px)" }}>‹</button>}
      {index < count - 1 && <button type="button" onClick={() => go(1)} aria-label={L("Siguiente", "Next")} style={{ ...round, right:10, top:"calc(50% - 22px)" }}>›</button>}
    </div>, document.body);
}
