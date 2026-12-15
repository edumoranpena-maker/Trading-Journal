// Composer de Thread: el mismo para la publicación inicial y para los updates. Al publicar se cierra al instante y entrega
// texto y archivos a la cola (lib/threadOutbox), que gestiona el envío, el estado y los reintentos de cada publicación.
// Solo el texto se guarda como borrador; los archivos no pueden sobrevivir a una recarga.
import { useState, useRef, useEffect } from "react";
import { useDraftState } from "../../lib/persist";
import { useLinkPreviews, LinkPreviewCard } from "../../lib/linkPreview";
import { useAttachments, AttachButtons, DropHint } from "./useAttachments";
import { confirmAction } from "../../lib/confirm";
import { useComposerBack, useAboveKeyboard } from "./composerBack";
import ThreadAttachments from "./ThreadAttachments";

export const extOf = name => ((name || "").includes(".") ? name.split(".").pop() : "").toUpperCase().slice(0, 5) || "FILE";
export const sizeOf = b => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

export default function ThreadComposer({ G, lang, draftId, placeholder, submitLabel, onPublish, onCancel, onExpand, inputRef, aboveKeyboard }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [f, setF, dr] = useDraftState(draftId, null, () => ({ text:"" }));
  const previews = useLinkPreviews(f.text);
  const rootRef = useRef(null), [width, setWidth] = useState(999);
  const { files, setFiles, filesRef, error, setError, remove, pick, dragging, dnd, onPaste } = useAttachments({ lang, rootRef });
  useEffect(() => { const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width)); ro.observe(rootRef.current); return () => ro.disconnect(); }, []);

  function publish() {
    if (!f.text.trim() && !files.length) return;
    const payload = { content:f.text.trim(), files:files.map(({ file, kind, url }) => ({ file, kind, url })) };
    filesRef.current = []; setFiles([]); dr.clear();      // los archivos pasan a la cola, que se encarga de las vistas previas
    onPublish(payload);
  }
  const cancel = async () => { if ((f.text.trim() || files.length) && !(await confirmAction({ message:L("¿Descartar lo que has escrito?", "Discard what you wrote?"), confirmLabel:L("Descartar", "Discard") }))) return; dr.clear(); onCancel?.(); };

  const ownRef = useRef(null), textRef = inputRef || ownRef;
  // Con «Cancelar» (updates) es un modal mientras está abierto; la publicación inicial, fija, solo cuando tiene contenido.
  const dirty = !!(f.text.trim() || files.length);
  const discardAll = () => {
    if (onCancel) { dr.clear(); return onCancel(); }
    files.forEach(x => x.url && URL.revokeObjectURL(x.url));
    dr.discard(); setFiles([]); setError(null);
  };
  const confirmEl = useComposerBack({ isOpen:!!onCancel || dirty, dirty, onDiscard:discardAll, inputRef:textRef, rootRef, G, lang });
  const actionsRef = useRef(null), room = useAboveKeyboard(aboveKeyboard, textRef, actionsRef);

  const bare = { background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:12, padding:"6px 2px", color:G.textSec, display:"inline-flex", alignItems:"center", gap:6 };
  const empty = !f.text.trim() && !files.length;
  const compact = width < (onCancel ? 350 : 290);   // en pantallas estrechas los adjuntos pasan a solo icono para que todo quepa en una línea
  const publishBtn = <button type="button" onClick={publish} disabled={empty} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:compact ? "8px 14px" : "9px 20px", fontWeight:600, fontSize:12, cursor:"pointer", opacity:empty ? 0.5 : 1, flexShrink:0 }}>{submitLabel}</button>;
  return <div ref={rootRef} data-composer {...dnd} style={{ position:"relative", borderTop:`1px solid ${G.border}`, padding:"16px 0" }} onPaste={onPaste}>
    {dragging && <DropHint G={G} lang={lang}/>}
    {dr.restored && <p role="status" style={{ fontSize:11, color:G.yellow, marginBottom:8 }}>{L("Borrador sin guardar recuperado.", "Unsaved draft restored.")}</p>}
    <textarea ref={textRef} aria-label={L("Texto", "Text")} rows={4} value={f.text} onChange={e => setF({ text:e.target.value })} placeholder={placeholder}
      style={{ width:"100%", resize:"vertical", background:G.bg, border:`1px solid ${G.border}`, borderRadius:10, padding:"10px 12px", color:G.textPrimary, fontSize:14, lineHeight:1.6, outline:"none", fontFamily:G.fontUI, fieldSizing:"content", minHeight:96 }}/>
    <ThreadAttachments G={G} lang={lang} files={files} setFiles={setFiles} onRemove={remove} bare={bare}/>
    {previews.length > 0 && <div style={{ display:"flex", gap:10, overflowX:"auto", marginTop:10, paddingBottom:4 }}>{previews.map(p => <LinkPreviewCard key={p.url} G={G} preview={p} onExpand={onExpand}/>)}</div>}
    {error && <p role="alert" style={{ fontSize:11, color:G.red, marginTop:8 }}>{error}</p>}
    <div ref={actionsRef} style={{ display:"flex", alignItems:"center", gap:compact ? 6 : 14, marginTop:10, flexWrap:"nowrap", minWidth:0 }}>
      <AttachButtons lang={lang} pick={pick} compact={compact} bare={bare}/>
      <span style={{ flex:1, minWidth:0 }}/>
      {publishBtn}
      {onCancel && <button type="button" style={{ ...bare, flexShrink:0 }} onClick={cancel}>{L("Cancelar", "Cancel")}</button>}
    </div>
    {room > 0 && <div aria-hidden="true" style={{ height:room }}/>}
    {confirmEl}
  </div>;
}
