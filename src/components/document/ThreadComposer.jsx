// Composer de Thread: el mismo para la publicación inicial y para los updates. Al publicar se cierra al instante y entrega
// texto y archivos a la cola (lib/threadOutbox), que gestiona el envío, el estado y los reintentos de cada publicación.
// Solo el texto se guarda como borrador; los archivos no pueden sobrevivir a una recarga.
import { useState, useRef, useEffect } from "react";
import { useDraftState } from "../../lib/persist";
import { useLinkPreviews, LinkPreviewCard } from "../../lib/linkPreview";

const MAX_MB = 50;
const kindOf = f => f.type.startsWith("image/") ? "image" : f.type.startsWith("video/") ? "video" : "file";
export const extOf = name => ((name || "").includes(".") ? name.split(".").pop() : "").toUpperCase().slice(0, 5) || "FILE";
export const sizeOf = b => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
const svg = c => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c}</svg>;

export default function ThreadComposer({ G, lang, draftId, placeholder, submitLabel, onPublish, onCancel, onExpand }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [f, setF, dr] = useDraftState(draftId, null, () => ({ text:"" }));
  const [files, setFiles] = useState([]);          // { id, file, kind, url }
  const [error, setError] = useState(null);
  const previews = useLinkPreviews(f.text);
  const filesRef = useRef(files); filesRef.current = files;
  useEffect(() => () => filesRef.current.forEach(x => x.url && URL.revokeObjectURL(x.url)), []);

  const add = list => {
    const ok = [], big = [];
    Array.from(list || []).forEach(file => { if (file.size > MAX_MB * 1024 * 1024) big.push(file.name); else { const kind = kindOf(file); ok.push({ id:`${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, file, kind, url:kind === "file" ? null : URL.createObjectURL(file) }); } });
    setFiles(prev => [...prev, ...ok]); setError(big.length ? L(`«${big.join(", ")}» supera ${MAX_MB} MB.`, `"${big.join(", ")}" exceeds ${MAX_MB} MB.`) : null);
  };
  const remove = id => setFiles(prev => { prev.filter(x => x.id === id).forEach(x => x.url && URL.revokeObjectURL(x.url)); return prev.filter(x => x.id !== id); });
  const pick = accept => { const i = document.createElement("input"); i.type = "file"; if (accept) i.accept = accept; i.multiple = true; i.onchange = () => add(i.files); i.click(); };

  function publish() {
    if (!f.text.trim() && !files.length) return;
    const payload = { content:f.text.trim(), files:files.map(({ file, kind, url }) => ({ file, kind, url })) };
    filesRef.current = []; setFiles([]); dr.clear();      // los archivos pasan a la cola, que se encarga de las vistas previas
    onPublish(payload);
  }
  const cancel = () => { if ((f.text.trim() || files.length) && !window.confirm(L("¿Descartar lo que has escrito?", "Discard what you wrote?"))) return; dr.clear(); onCancel?.(); };

  const bare = { background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:12, padding:"6px 2px", color:G.textSec, display:"inline-flex", alignItems:"center", gap:6 };
  const empty = !f.text.trim() && !files.length;
  return <div style={{ borderTop:`1px solid ${G.border}`, padding:"16px 0" }} onPaste={e => { const fl = Array.from(e.clipboardData?.files || []); if (fl.length) { e.preventDefault(); add(fl); } }}>
    {dr.restored && <p role="status" style={{ fontSize:11, color:G.yellow, marginBottom:8 }}>{L("Borrador sin guardar recuperado.", "Unsaved draft restored.")}</p>}
    <textarea aria-label={L("Texto", "Text")} rows={4} value={f.text} onChange={e => setF({ text:e.target.value })} placeholder={placeholder}
      style={{ width:"100%", resize:"vertical", background:G.bg, border:`1px solid ${G.border}`, borderRadius:10, padding:"10px 12px", color:G.textPrimary, fontSize:14, lineHeight:1.6, outline:"none", fontFamily:G.fontUI, fieldSizing:"content", minHeight:96 }}/>
    {files.length > 0 && <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:10 }}>{files.map(x => x.kind === "file"
      ? <div key={x.id} style={{ display:"flex", alignItems:"center", gap:8, border:`1px solid ${G.border}`, borderRadius:10, padding:"6px 6px 6px 8px", maxWidth:"100%" }}>
          <span style={{ fontSize:10, fontWeight:700, color:G.textSec, border:`1px solid ${G.border}`, borderRadius:6, padding:"4px 5px" }}>{extOf(x.file.name)}</span>
          <span style={{ fontSize:12, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:160 }}>{x.file.name}</span>
          <span style={{ fontSize:11, color:G.textMuted }}>{sizeOf(x.file.size)}</span>
          <button type="button" aria-label={L("Quitar adjunto", "Remove attachment")} onClick={() => remove(x.id)} style={{ ...bare, padding:"2px 6px" }}>✕</button></div>
      : <div key={x.id} style={{ position:"relative", width:84, height:84, borderRadius:10, overflow:"hidden", background:G.surfaceHov }}>
          {x.kind === "image" ? <img src={x.url} alt={x.file.name} style={{ width:"100%", height:"100%", objectFit:"cover" }}/> : <video src={x.url} muted playsInline preload="metadata" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>}
          {x.kind === "video" && <span aria-hidden="true" style={{ position:"absolute", left:6, bottom:4, fontSize:10, color:"#fff" }}>▶</span>}
          <button type="button" aria-label={L("Quitar adjunto", "Remove attachment")} onClick={() => remove(x.id)} style={{ position:"absolute", top:3, right:3, width:22, height:22, borderRadius:"50%", border:"none", background:"rgba(0,0,0,0.65)", color:"#fff", cursor:"pointer", fontSize:11 }}>✕</button>
        </div>)}</div>}
    {previews.length > 0 && <div style={{ display:"flex", gap:10, overflowX:"auto", marginTop:10, paddingBottom:4 }}>{previews.map(p => <LinkPreviewCard key={p.url} G={G} preview={p} onExpand={onExpand}/>)}</div>}
    {error && <p role="alert" style={{ fontSize:11, color:G.red, marginTop:8 }}>{error}</p>}
    <div style={{ display:"flex", alignItems:"center", gap:14, marginTop:10, flexWrap:"wrap" }}>
      <button type="button" style={bare} onClick={() => pick("image/*,video/*")} aria-label={L("Imagen o vídeo", "Image or video")}>{svg(<><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5L5 20"/></>)}{L("Imagen/vídeo", "Image/video")}</button>
      <button type="button" style={bare} onClick={() => pick("")} aria-label={L("Archivo", "File")}>{svg(<path d="m21 11.5-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/>)}{L("Archivo", "File")}</button>
      <span style={{ flex:1 }}/>
      {onCancel && <button type="button" style={bare} onClick={cancel}>{L("Cancelar", "Cancel")}</button>}
      <button type="button" onClick={publish} disabled={empty} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"9px 20px", fontWeight:600, fontSize:12, cursor:"pointer", opacity:empty ? 0.5 : 1 }}>{submitLabel}</button>
    </div>
  </div>;
}
