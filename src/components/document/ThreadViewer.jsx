// Visor global del Thread: toda la multimedia (imágenes, vídeos y previsualizaciones de enlaces) de la publicación inicial
// y de los updates, en el orden en que aparecen. Gestos reproducidos de Planation (bloqueo de dirección, umbral de
// deslizamiento, pellizco 1×–5×, doble toque 2.5×, límites de arrastre) con eventos de puntero, sin dependencias.
import { useState, useRef, useEffect, useCallback } from "react";
import { useOverlay } from "../../lib/overlays";
import { LinkPane, LinkifiedText } from "../../lib/linkPreview";
import FilePreview from "./FilePreview";

const SWIPE_RATIO = 1.4, LOCK_PX = 8, SWIPE_MIN = 50, MAX_ZOOM = 5, DOUBLE_TAP_MS = 280, DOUBLE_ZOOM = 2.5;
const HIDE_MS = 10000, DESC_LEN = 120, SLIDE_MS = 220, EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mid = (a, b) => ({ x:(a.x + b.x) / 2, y:(a.y + b.y) / 2 });

function useFinePointer() {   // flechas solo con ratón/trackpad; en táctil se navega con gestos
  const q = "(hover: hover) and (pointer: fine)";
  const [fine, setFine] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q), f = () => setFine(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return fine;
}

export default function ThreadViewer({ G, lang, items, groups, start, onClose }) {
  const L = (es, en) => lang === "en" ? en : es;
  const fine = useFinePointer();
  const [idx, setIdx] = useState(start), [dragX, setDragX] = useState(0), [anim, setAnim] = useState(false);
  const [z, setZ] = useState({ s:1, x:0, y:0, anim:false }), [visible, setVisible] = useState(true), [expanded, setExpanded] = useState(false);
  const stage = useRef(null), imgRef = useRef(null), timer = useRef(null), tapTimer = useRef(null), lastTap = useRef(0), pts = useRef(new Map()), gs = useRef({});
  const st = useRef({}); st.current = { idx, z, expanded };
  const count = items.length, cur = items[idx];
  const group = groups.find(g => idx >= g.start && idx < g.start + g.count) || groups[0];
  useOverlay(true, onClose);

  // Evita que el navegador amplíe la página con el pellizco (igual que Planation)
  useEffect(() => {
    let meta = document.querySelector("meta[name=viewport]"); if (!meta) { meta = document.createElement("meta"); meta.name = "viewport"; document.head.appendChild(meta); }
    const prev = meta.content; meta.content = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";
    return () => { meta.content = prev; };
  }, []);

  // Contador, X y descripción: se ocultan a los 10 s; tocar los vuelve a mostrar y reinicia el plazo
  const show = useCallback(() => { setVisible(true); clearTimeout(timer.current); if (!st.current.expanded) timer.current = setTimeout(() => setVisible(false), HIDE_MS); }, []);
  useEffect(() => { show(); setZ({ s:1, x:0, y:0, anim:false }); return () => clearTimeout(timer.current); }, [idx, show]);
  useEffect(() => { setExpanded(false); }, [group.id]);
  useEffect(() => { stage.current.querySelectorAll("video").forEach(v => { if (Number(v.dataset.i) !== idx) v.pause(); }); }, [idx]);   // nada sigue sonando fuera de pantalla
  const setExp = next => { setExpanded(next); clearTimeout(timer.current); setVisible(true); if (!next) timer.current = setTimeout(() => setVisible(false), HIDE_MS); };

  const clampPan = (x, y, s) => {
    const sg = stage.current, im = imgRef.current; if (!sg || !im) return { x:0, y:0 };
    const mx = Math.max(0, (im.offsetWidth * s - sg.clientWidth) / 2), my = Math.max(0, (im.offsetHeight * s - sg.clientHeight) / 2);
    return { x:Math.max(-mx, Math.min(mx, x)), y:Math.max(-my, Math.min(my, y)) };
  };
  const slideTo = useCallback(d => {     // d = +1 siguiente, -1 anterior (con animación horizontal)
    const n = st.current.idx + d, W = stage.current.clientWidth;
    if (n < 0 || n >= count) { setAnim(true); setDragX(0); setTimeout(() => setAnim(false), SLIDE_MS); return; }
    setAnim(true); setDragX(-d * W);
    setTimeout(() => { setAnim(false); setIdx(n); setDragX(0); }, SLIDE_MS);
  }, [count]);
  const snapBack = () => { setAnim(true); setDragX(0); setTimeout(() => setAnim(false), SLIDE_MS); };
  const zoomTo = (s, x = 0, y = 0, animate = false) => { setZ({ s, ...clampPan(x, y, s), anim:animate }); if (animate) setTimeout(() => setZ(p => ({ ...p, anim:false })), 250); };

  useEffect(() => {
    const k = e => { if (e.key === "Escape") onClose(); else if (st.current.z.s <= 1.05 && e.key === "ArrowRight") slideTo(1); else if (st.current.z.s <= 1.05 && e.key === "ArrowLeft") slideTo(-1); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [onClose, slideTo]);
  useEffect(() => {   // rueda / trackpad: zoom progresivo
    const el = stage.current, w = e => {
      if (items[st.current.idx].type !== "image") return; e.preventDefault();
      const s = Math.min(MAX_ZOOM, Math.max(1, st.current.z.s * Math.exp(-e.deltaY * 0.0035)));
      setZ(p => ({ s, ...(s <= 1 ? { x:0, y:0 } : clampPan(p.x, p.y, s)), anim:false }));
    };
    el.addEventListener("wheel", w, { passive:false }); return () => el.removeEventListener("wheel", w);
  }, [items]);

  const ignore = e => { const t = e.target; if (t.closest?.("a,button,iframe,audio,[data-nogesture]")) return true; if (t.tagName === "VIDEO") { const r = t.getBoundingClientRect(); return e.clientY > r.bottom - 64; } return false; };
  const onDown = e => {
    if (ignore(e)) return;
    if (!(e.target.tagName === "VIDEO")) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ } }
    pts.current.set(e.pointerId, { x:e.clientX, y:e.clientY }); const g = gs.current;
    if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; Object.assign(g, { mode:"pinch", d0:dist(a, b), s0:st.current.z.s, o0:{ x:st.current.z.x, y:st.current.z.y }, m0:mid(a, b) }); return; }
    Object.assign(g, { mode:null, x0:e.clientX, y0:e.clientY, t0:Date.now(), o0:{ x:st.current.z.x, y:st.current.z.y }, moved:false, locked:null });
  };
  const onMove = e => {
    if (e.pointerType === "mouse" && !visible) show();
    const p = pts.current.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; const g = gs.current;
    if (g.mode === "pinch" && pts.current.size >= 2) {      // pellizco: progresivo, entre 1× y 5×
      if (cur.type !== "image") return; const [a, b] = [...pts.current.values()], s = Math.min(MAX_ZOOM, Math.max(1, g.s0 * dist(a, b) / g.d0)), m = mid(a, b);
      setZ({ s, ...clampPan(g.o0.x + m.x - g.m0.x, g.o0.y + m.y - g.m0.y, s), anim:false }); g.moved = true; return;
    }
    if (g.mode === "pinch" || pts.current.size !== 1) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (Math.abs(dx) > LOCK_PX || Math.abs(dy) > LOCK_PX) g.moved = true;
    if (st.current.z.s > 1.05) { setZ(prev => ({ s:prev.s, ...clampPan(g.o0.x + dx, g.o0.y + dy, prev.s), anim:false })); return; }   // con zoom: solo se mueve la imagen
    if (!g.locked && g.moved) g.locked = Math.abs(dx) > Math.abs(dy) * SWIPE_RATIO ? "h" : "v";
    if (g.locked === "h") { const i = st.current.idx; setDragX((dx > 0 && i === 0) || (dx < 0 && i === count - 1) ? dx * 0.25 : dx); }
  };
  const onUp = e => {
    if (!pts.current.delete(e.pointerId)) return; const g = gs.current;
    if (g.mode === "pinch") { if (pts.current.size < 2) { g.mode = "after"; if (st.current.z.s < 1.05) zoomTo(1, 0, 0, true); } return; }
    if (g.mode === "after") { if (!pts.current.size) g.mode = null; return; }
    const dx = e.clientX - g.x0;
    if (g.locked === "h") { g.locked = null; Math.abs(dx) >= SWIPE_MIN ? slideTo(dx < 0 ? 1 : -1) : snapBack(); return; }
    if (g.moved || Date.now() - g.t0 > 350 || e.type === "pointercancel") return;
    const now = Date.now();                                  // toque: doble toque = zoom; toque simple = mostrar/ocultar controles
    if (now - lastTap.current < DOUBLE_TAP_MS && cur.type === "image") { clearTimeout(tapTimer.current); lastTap.current = 0; st.current.z.s > 1.05 ? zoomTo(1, 0, 0, true) : zoomTo(DOUBLE_ZOOM, 0, 0, true); }
    else { lastTap.current = now; clearTimeout(tapTimer.current); tapTimer.current = setTimeout(() => { if (visible) { clearTimeout(timer.current); setVisible(false); } else show(); }, cur.type === "image" ? DOUBLE_TAP_MS : 0); }
  };

  const slide = (i, current) => {
    const it = items[i]; if (!it) return null;
    return <div key={i} data-slide style={{ position:"absolute", top:0, bottom:0, width:"100%", left:`${(i - idx) * 100}%`, display:"flex", alignItems:"center", justifyContent:"center" }}>
      {it.type === "image" && <img ref={current ? imgRef : null} src={it.url} alt={it.name || ""} draggable={false} style={{ maxWidth:"100%", maxHeight:"100%", objectFit:"contain", userSelect:"none", WebkitUserDrag:"none",
        transform:current ? `translate(${z.x}px, ${z.y}px) scale(${z.s})` : "none", transition:current && z.anim ? "transform .22s ease" : "none", cursor:current && z.s > 1.05 ? "grab" : "default" }}/>}
      {it.type === "video" && <video data-i={i} src={it.url} controls={current} playsInline preload="metadata" style={{ maxWidth:"100%", maxHeight:"100%" }}/>}
      {it.type === "file" && (current ? <FilePreview G={G} lang={lang} name={it.name} mime={it.mime} size={it.size} url={it.url}/> : <span style={{ color:"#fff", fontSize:13, padding:24, overflowWrap:"anywhere" }}>{it.name}</span>)}
      {it.type === "link" && <div style={{ width:"min(92vw, 560px)", maxHeight:"84vh", overflowY:"auto", background:G.surface, border:`1px solid ${G.border}`, borderRadius:22 }}><LinkPane G={G} lang={lang} preview={current ? it.preview : { ...it.preview, embed:null }}/></div>}
    </div>;
  };
  const desc = (group.text || "").trim(), long = desc.length > DESC_LEN;
  const chrome = { transition:"opacity .22s", opacity:visible ? 1 : 0, pointerEvents:visible ? "auto" : "none" };
  const arrow = side => <button type="button" aria-label={side < 0 ? L("Anterior", "Previous") : L("Siguiente", "Next")} onClick={() => slideTo(side)}
    style={{ ...chrome, position:"absolute", top:"50%", [side < 0 ? "left" : "right"]:16, transform:"translateY(-50%)", width:40, height:40, borderRadius:"50%", border:"1px solid rgba(255,255,255,0.15)", background:"rgba(20,20,20,0.6)", color:"#fff", cursor:"pointer", fontSize:20, zIndex:3 }}>{side < 0 ? "‹" : "›"}</button>;

  return <div role="dialog" aria-modal="true" aria-label={L("Visor de multimedia", "Media viewer")} style={{ position:"fixed", inset:0, zIndex:2000, background:"rgba(0,0,0,0.96)", overscrollBehavior:"contain" }}>
    <div ref={stage} data-stage onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      style={{ position:"absolute", inset:0, overflow:"hidden", touchAction:cur?.type === "file" ? "pan-y" : "none", cursor:z.s > 1.05 ? "grab" : "default" }}>
      <div data-strip style={{ position:"absolute", inset:0, transform:`translate3d(${dragX}px,0,0)`, transition:anim ? `transform ${SLIDE_MS}ms ${EASE}` : "none" }}>
        {slide(idx - 1, false)}{slide(idx, true)}{slide(idx + 1, false)}
      </div>
    </div>
    <div style={{ ...chrome, position:"absolute", top:0, left:0, right:0, height:"calc(max(12px, env(safe-area-inset-top)) + 52px)", display:"flex", justifyContent:"center", paddingTop:"max(12px, env(safe-area-inset-top))", zIndex:3, pointerEvents:"none" }}>
      <span data-counter className="num" style={{ alignSelf:"flex-start", marginTop:6, padding:"6px 14px", borderRadius:999, background:"rgba(20,20,20,0.7)", color:"#fff", fontSize:13, fontWeight:600 }}>{idx - group.start + 1} / {group.count}</span>
    </div>
    <button type="button" aria-label={L("Cerrar", "Close")} onClick={onClose} style={{ ...chrome, position:"absolute", top:"max(12px, env(safe-area-inset-top))", right:14, width:40, height:40, borderRadius:"50%", border:"1px solid rgba(255,255,255,0.15)", background:"rgba(20,20,20,0.7)", color:"#fff", cursor:"pointer", zIndex:4 }}>✕</button>
    {fine && idx > 0 && arrow(-1)}{fine && idx < count - 1 && arrow(1)}
    {desc && <div style={{ ...chrome, position:"absolute", left:0, right:0, bottom:0, paddingTop:44, background:"linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.5) 55%, transparent 100%)", zIndex:3, pointerEvents:"none" }}>
      <div data-nogesture style={{ pointerEvents:visible ? "auto" : "none", padding:"14px 18px max(14px, env(safe-area-inset-bottom))", maxHeight:expanded ? "38vh" : "none", overflowY:expanded ? "auto" : "visible", overscrollBehavior:"contain" }}
        onClick={() => { if (long && !expanded) setExp(true); }}>
        <p data-desc style={{ margin:0, fontFamily:G.fontUI, fontSize:13, lineHeight:1.5, color:"rgba(255,255,255,0.94)", whiteSpace:"pre-wrap", overflowWrap:"anywhere",
          display:!expanded && long ? "-webkit-box" : "block", WebkitLineClamp:!expanded && long ? 2 : undefined, WebkitBoxOrient:!expanded && long ? "vertical" : undefined, overflow:!expanded && long ? "hidden" : "visible" }}><LinkifiedText G={{ ...G, blue:"#8ab4ff" }} text={desc}/></p>
        {long && <button type="button" onClick={e => { e.stopPropagation(); setExp(!expanded); }} style={{ marginTop:4, background:"none", border:"none", padding:0, cursor:"pointer", fontFamily:G.fontUI, fontSize:12, fontWeight:700, color:"#fff" }}>{expanded ? L("Ver menos", "See less") : L("Ver más", "See more")}</button>}
      </div></div>}
  </div>;
}
