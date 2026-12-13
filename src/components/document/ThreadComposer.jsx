// Composer de Thread: el mismo para la publicación inicial y para los updates (solo cambia la acción de publicar).
// Texto + imágenes + vídeos + enlaces. Los adjuntos se ven antes de publicar y se pueden retirar.
// El texto se guarda como borrador; los archivos no (el navegador no puede conservarlos entre recargas).
import { useState, useRef, useEffect } from "react";
import { useDraftState } from "../../lib/persist";
import { useLinkPreviews, LinkPreviewCard } from "../../lib/linkPreview";

export default function ThreadComposer({ G, lang, draftId, placeholder, submitLabel, onPublish, onCancel, onExpand }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [f, setF, dr] = useDraftState(draftId, null, () => ({ text:"" }));
  const [files, setFiles] = useState([]);          // { id, file, kind, url }
  const [urlOpen, setUrlOpen] = useState(false), [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState(null);
  const previews = useLinkPreviews(f.text);
  const filesRef = useRef(files); filesRef.current = files;
  useEffect(() => () => filesRef.current.forEach(x => URL.revokeObjectURL(x.url)), []);

  const add = list => setFiles(prev => [...prev, ...Array.from(list || []).filter(x => /^(image|video)\//.test(x.type))
    .map(file => ({ id:`${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, file, kind:file.type.startsWith("video/") ? "video" : "image", url:URL.createObjectURL(file) }))]);
  const remove = id => setFiles(prev => { prev.filter(x => x.id === id).forEach(x => URL.revokeObjectURL(x.url)); return prev.filter(x => x.id !== id); });
  const pick = accept => { const i = document.createElement("input"); i.type = "file"; i.accept = accept; i.multiple = true; i.onchange = () => add(i.files); i.click(); };
  const addUrl = () => { const u = url.trim(); if (!/^https?:\/\/\S+$/i.test(u)) return setError(L("Escribe una URL válida que empiece por http(s)://", "Enter a valid URL starting with http(s)://")); setError(null); setF(p => ({ ...p, text:(p.text ? p.text.trimEnd() + "\n" : "") + u })); setUrl(""); setUrlOpen(false); };

  async function publish() {
    setBusy(true); setError(null);
    const { error } = await onPublish({ content:f.text.trim(), files:files.map(({ file, kind }) => ({ file, kind })) });
    setBusy(false);
    if (error) return setError(error);
    dr.clear(); files.forEach(x => URL.revokeObjectURL(x.url));
  }
  const cancel = () => { if ((f.text.trim() || files.length) && !window.confirm(L("¿Descartar lo que has escrito?", "Discard what you wrote?"))) return; dr.clear(); onCancel?.(); };

  const bare = { background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:12, padding:"6px 2px", color:G.textSec };
  const empty = !f.text.trim() && !files.length;
  return <div style={{ borderTop:`1px solid ${G.border}`, padding:"16px 0" }} onPaste={e => { const fl = Array.from(e.clipboardData?.files || []); if (fl.length) { e.preventDefault(); add(fl); } }}>
    {dr.restored && <p role="status" style={{ fontSize:11, color:G.yellow, marginBottom:8 }}>{L("Borrador sin guardar recuperado.", "Unsaved draft restored.")}</p>}
    <textarea aria-label={L("Texto", "Text")} rows={4} value={f.text} onChange={e => setF({ text:e.target.value })} placeholder={placeholder} disabled={busy}
      style={{ width:"100%", resize:"vertical", background:G.bg, border:`1px solid ${G.border}`, borderRadius:10, padding:"10px 12px", color:G.textPrimary, fontSize:14, lineHeight:1.6, outline:"none", fontFamily:G.fontUI, fieldSizing:"content", minHeight:96 }}/>
    {files.length > 0 && <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:10 }}>{files.map(x => <div key={x.id} style={{ position:"relative", width:84, height:84, borderRadius:10, overflow:"hidden", background:G.surfaceHov }}>
      {x.kind === "image" ? <img src={x.url} alt={x.file.name} style={{ width:"100%", height:"100%", objectFit:"cover" }}/> : <video src={x.url} muted playsInline preload="metadata" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>}
      {x.kind === "video" && <span aria-hidden="true" style={{ position:"absolute", left:6, bottom:4, fontSize:10, color:"#fff" }}>▶</span>}
      <button type="button" aria-label={L("Quitar adjunto", "Remove attachment")} onClick={() => remove(x.id)} disabled={busy} style={{ position:"absolute", top:3, right:3, width:22, height:22, borderRadius:"50%", border:"none", background:"rgba(0,0,0,0.65)", color:"#fff", cursor:"pointer", fontSize:11 }}>✕</button>
    </div>)}</div>}
    {previews.length > 0 && <div style={{ display:"flex", gap:10, overflowX:"auto", marginTop:10, paddingBottom:4 }}>{previews.map(p => <LinkPreviewCard key={p.url} G={G} preview={p} onExpand={onExpand}/>)}</div>}
    {urlOpen && <div style={{ display:"flex", gap:6, marginTop:10 }}>
      <input autoFocus aria-label="URL" value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && addUrl()} placeholder="https://…" style={{ flex:1, background:G.bg, border:`1px solid ${G.border}`, borderRadius:8, padding:"8px 10px", color:G.textPrimary, fontSize:12 }}/>
      <button type="button" onClick={addUrl} style={{ ...bare, color:G.accent }}>{L("Añadir", "Add")}</button></div>}
    {error && <p role="alert" style={{ fontSize:11, color:G.red, marginTop:8 }}>{error}</p>}
    <div style={{ display:"flex", alignItems:"center", gap:12, marginTop:10, flexWrap:"wrap" }}>
      <button type="button" style={bare} onClick={() => pick("image/*")} disabled={busy}>{L("Imagen", "Image")}</button>
      <button type="button" style={bare} onClick={() => pick("video/*")} disabled={busy}>{L("Vídeo", "Video")}</button>
      <button type="button" style={bare} onClick={() => setUrlOpen(o => !o)} disabled={busy}>{L("Enlace", "Link")}</button>
      <span style={{ flex:1 }}/>
      {onCancel && <button type="button" style={bare} onClick={cancel} disabled={busy}>{L("Cancelar", "Cancel")}</button>}
      <button type="button" onClick={publish} disabled={busy || empty} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"9px 20px", fontWeight:600, fontSize:12, cursor:"pointer", opacity:busy || empty ? 0.5 : 1 }}>
        {busy ? L("Publicando…", "Publishing…") : submitLabel}</button>
    </div>
  </div>;
}
