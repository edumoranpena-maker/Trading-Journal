// Pestaña Thread: publicación inicial + updates (cronológicos) con imágenes, vídeos y previsualización de enlaces.
import { useState, useEffect, useCallback, useRef } from "react";
import { fetchThread, createThread, addUpdate } from "../../services/backtestingThreadService";
import { useLinkPreviews, LinkifiedText, LinkPreviewCard, LinkExpandModal } from "../../lib/linkPreview";
import { useOverlay } from "../../lib/overlays";
import ThreadComposer from "./ThreadComposer";

// Visor de imágenes de una publicación: anterior/siguiente, deslizar, zoom con toque y cierre con Atrás.
function ImageViewer({ G, lang, images, start, onClose }) {
  const [i, setI] = useState(start), [zoom, setZoom] = useState(false), x0 = useRef(null);
  useOverlay(true, onClose);
  const go = d => { setZoom(false); setI(n => (n + d + images.length) % images.length); };
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  const btn = { position:"absolute", top:"50%", transform:"translateY(-50%)", background:"rgba(0,0,0,0.5)", color:"#fff", border:"none", width:40, height:40, borderRadius:"50%", cursor:"pointer", fontSize:20 };
  return <div role="dialog" aria-modal="true" aria-label={lang === "en" ? "Image viewer" : "Visor de imágenes"} onClick={onClose} style={{ position:"fixed", inset:0, zIndex:2000, background:"rgba(0,0,0,0.94)", display:"flex", alignItems:"center", justifyContent:"center", touchAction:"pan-y" }}
    onTouchStart={e => { x0.current = e.touches[0].clientX; }} onTouchEnd={e => { const dx = e.changedTouches[0].clientX - x0.current; if (!zoom && Math.abs(dx) > 50 && images.length > 1) go(dx < 0 ? 1 : -1); }}>
    <img src={images[i].url} alt={images[i].file_name || ""} onClick={e => { e.stopPropagation(); setZoom(z => !z); }} style={{ maxWidth:"100%", maxHeight:"100%", objectFit:"contain", transform:zoom ? "scale(2)" : "none", cursor:zoom ? "zoom-out" : "zoom-in", transition:"transform .2s" }}/>
    <button type="button" aria-label="Cerrar" onClick={onClose} style={{ position:"absolute", top:14, right:14, width:40, height:40, borderRadius:"50%", border:"none", background:"rgba(0,0,0,0.5)", color:"#fff", cursor:"pointer" }}>✕</button>
    {images.length > 1 && <><button type="button" aria-label="Anterior" onClick={e => { e.stopPropagation(); go(-1); }} style={{ ...btn, left:10 }}>‹</button>
      <button type="button" aria-label="Siguiente" onClick={e => { e.stopPropagation(); go(1); }} style={{ ...btn, right:10 }}>›</button>
      <span style={{ position:"absolute", bottom:18, color:"#fff", fontSize:12 }}>{i + 1} / {images.length}</span></>}
  </div>;
}

function Post({ G, lang, label, entry, onImage, onExpand }) {
  const previews = useLinkPreviews(entry.content, 0);
  const images = entry.media.filter(m => m.type === "image"), videos = entry.media.filter(m => m.type === "video");
  const date = new Date(entry.created_at).toLocaleString(lang === "en" ? "en-US" : "es-ES", { day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" }).toUpperCase();
  return <article style={{ padding:"18px 0", borderTop:`1px solid ${G.border}` }}>
    <div style={{ fontSize:11, letterSpacing:"0.08em", color:G.textSec, marginBottom:10 }}>{label} · <time dateTime={entry.created_at}>{date}</time></div>
    {entry.content && <p style={{ fontSize:15, lineHeight:1.65, whiteSpace:"pre-wrap", overflowWrap:"anywhere" }}><LinkifiedText G={G} text={entry.content}/></p>}
    {images.length > 0 && <div style={{ display:"grid", gridTemplateColumns:images.length === 1 ? "1fr" : "1fr 1fr", gap:6, marginTop:12 }}>{images.map((m, n) =>
      <button key={m.id} type="button" onClick={() => onImage(images, n)} aria-label={m.file_name || "Imagen"} style={{ padding:0, border:"none", background:G.surfaceHov, borderRadius:12, overflow:"hidden", cursor:"zoom-in" }}>
        <img src={m.url} alt={m.file_name || ""} loading="lazy" style={{ width:"100%", height:images.length === 1 ? "auto" : 150, maxHeight:images.length === 1 ? 340 : 150, objectFit:"cover", display:"block" }}/></button>)}</div>}
    {videos.map(m => <video key={m.id} src={m.url} controls playsInline preload="metadata" style={{ width:"100%", maxHeight:360, borderRadius:12, marginTop:12, background:"#000" }}/>)}
    {previews.length > 0 && <div style={{ display:"flex", gap:10, overflowX:"auto", marginTop:12, paddingBottom:4 }}>{previews.map(p => <LinkPreviewCard key={p.url} G={G} preview={p} onExpand={onExpand}/>)}</div>}
  </article>;
}

export default function ThreadTab({ G, lang, tradeId }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [thread, setThread] = useState(undefined), [error, setError] = useState(null);
  const [adding, setAdding] = useState(false), [viewer, setViewer] = useState(null), [expanded, setExpanded] = useState(null);
  const load = useCallback(async () => { setError(null); const { data, error } = await fetchThread(tradeId); if (error) setError(error); else setThread(data); }, [tradeId]);
  useEffect(() => { load(); }, [load]);

  const bare = { background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:13, padding:"8px 0", color:G.accent };
  if (thread === undefined) return error
    ? <div style={{ padding:"20px 0" }}><p role="alert" style={{ color:G.red, fontSize:12, marginBottom:10 }}>{error}</p><button type="button" style={bare} onClick={load}>{L("Reintentar", "Retry")}</button></div>
    : <p role="status" style={{ fontSize:12, color:G.textSec, padding:"20px 0" }}>{L("Cargando Thread…", "Loading Thread…")}</p>;

  const publishInitial = async payload => { const { data, error } = await createThread(tradeId, payload); if (error) return { error }; setThread({ ...data, media:[], updates:[] }); await load(); return {}; };
  const publishUpdate = async payload => { const { error } = await addUpdate(tradeId, thread.id, payload); if (error) return { error }; setAdding(false); await load(); return {}; };
  const common = { G, lang, onExpand:setExpanded };

  return <div style={{ paddingTop:8 }}>
    {error && <p role="alert" style={{ color:G.red, fontSize:12, margin:"8px 0" }}>{error}</p>}
    {thread === null
      ? <><p style={{ fontSize:13, color:G.textSec, padding:"16px 0 4px" }}>{L("Este trade aún no tiene publicación inicial. Es el contenido principal del hilo y se crea una sola vez.", "This trade has no initial post yet. It is the main content of the thread and is created once.")}</p>
          <ThreadComposer {...common} draftId={`thread:${tradeId}:initial`} placeholder={L("Escribe la publicación inicial…", "Write the initial post…")} submitLabel={L("Publicar", "Publish")} onPublish={publishInitial}/></>
      : <>
          <Post {...common} label={L("PUBLICACIÓN INICIAL", "INITIAL POST")} entry={thread} onImage={(images, n) => setViewer({ images, n })}/>
          {thread.updates.length > 0 && <div style={{ fontSize:13, fontWeight:600, padding:"14px 0 0" }}>Updates</div>}
          {thread.updates.map((u, n) => <Post key={u.id} {...common} label={`UPDATE ${n + 1}`} entry={u} onImage={(images, k) => setViewer({ images, n:k })}/>)}
          {adding
            ? <ThreadComposer {...common} draftId={`thread:${tradeId}:update`} placeholder={L("Escribe un update…", "Write an update…")} submitLabel={L("Publicar update", "Publish update")} onPublish={publishUpdate} onCancel={() => setAdding(false)}/>
            : <div style={{ borderTop:`1px solid ${G.border}`, paddingTop:6 }}><button type="button" style={bare} onClick={() => setAdding(true)}>+ {L("Añadir update", "Add update")}</button></div>}
        </>}
    {viewer && <ImageViewer G={G} lang={lang} images={viewer.images} start={viewer.n} onClose={() => setViewer(null)}/>}
    <LinkExpandModal G={G} lang={lang} preview={expanded} onClose={() => setExpanded(null)}/>
  </div>;
}
