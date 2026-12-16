// Adjuntar archivos (botones, Ctrl+V y arrastrar desde el escritorio). Lo usan el composer y la edición.
import { useState, useRef, useEffect } from "react";
import { useFinePointer } from "../../lib/useFinePointer";

const MAX_MB = 50;
const kindOf = f => f.type.startsWith("image/") ? "image" : f.type.startsWith("video/") ? "video" : "file";
const svg = c => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c}</svg>;

export function useAttachments({ lang, rootRef, active = true, disabled = false }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [files, setFiles] = useState([]);          // { id, file, kind, url }
  const [error, setError] = useState(null);
  const fine = useFinePointer();                       // pegar con Ctrl+V desde cualquier sitio y arrastrar archivos: solo en escritorio
  const [dragging, setDragging] = useState(false), depth = useRef(0), pasteRef = useRef(null);
  const filesRef = useRef(files); filesRef.current = files;
  useEffect(() => () => filesRef.current.forEach(x => x.url && URL.revokeObjectURL(x.url)), []);

  const add = list => {
    const ok = [], big = [];
    Array.from(list || []).forEach(file => { if (file.size > MAX_MB * 1024 * 1024) big.push(file.name); else { const kind = kindOf(file); ok.push({ id:`${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, file, kind, url:kind === "file" ? null : URL.createObjectURL(file) }); } });
    setFiles(prev => [...prev, ...ok]); setError(big.length ? L(`«${big.join(", ")}» supera ${MAX_MB} MB.`, `"${big.join(", ")}" exceeds ${MAX_MB} MB.`) : null);
  };
  const remove = id => setFiles(prev => { prev.filter(x => x.id === id).forEach(x => x.url && URL.revokeObjectURL(x.url)); return prev.filter(x => x.id !== id); });
  const pick = accept => { const i = document.createElement("input"); i.type = "file"; if (accept) i.accept = accept; i.multiple = true; i.onchange = () => add(i.files); i.click(); };

  // Ctrl+V: adjunta los archivos del portapapeles como si se hubieran elegido con los botones (mismas validaciones).
  // En escritorio también lee `items` y, si el portapapeles trae texto real, se pega solo el texto.
  pasteRef.current = e => {
    const cd = e.clipboardData; if (!cd || disabled) return;
    const list = Array.from(cd.files || []);
    if (fine) {
      Array.from(cd.items || []).forEach(it => { const x = it.kind === "file" ? it.getAsFile() : null; if (x && !list.some(y => y.name === x.name && y.size === x.size && y.type === x.type)) list.push(x); });
      const text = (cd.getData("text/plain") || "").trim();
      if (text && !/^file:\/\//i.test(text) && !list.some(x => x.name === text)) return;
    }
    if (!list.length) return;
    e.preventDefault(); add(list);
  };
  useEffect(() => {   // en escritorio, también si el foco no está en el campo de texto (pero no en otro campo editable)
    if (!fine || !active) return;
    const h = e => { const t = e.target, editor = document.querySelector("[data-editing]");   // editando, se pega en el editor
      if (rootRef.current && !rootRef.current.getClientRects().length) return;   // composer oculto (otra sección a la vista)
      if (editor && editor !== rootRef.current) return;
      if (rootRef.current?.contains(t) || (t instanceof Element && t.closest("input,textarea,select,[contenteditable]"))) return; pasteRef.current(e); };
    window.addEventListener("paste", h); return () => window.removeEventListener("paste", h);
  }, [fine, active]);
  // Arrastrar y soltar archivos sobre cualquier parte del composer (sin zona propia ni cambio de tamaño)
  const hasFiles = e => Array.from(e.dataTransfer?.types || []).includes("Files");
  const dnd = !fine ? {} : {
    onDragEnter:e => { if (!hasFiles(e)) return; e.preventDefault(); depth.current++; setDragging(true); },
    onDragOver:e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; },
    onDragLeave:e => { if (!hasFiles(e)) return; depth.current = Math.max(0, depth.current - 1); if (!depth.current) setDragging(false); },
    onDrop:e => { if (!hasFiles(e)) return; e.preventDefault(); depth.current = 0; setDragging(false); if (!disabled) add(e.dataTransfer.files); },
  };
  useEffect(() => { const r = () => { depth.current = 0; setDragging(false); }; window.addEventListener("dragend", r); window.addEventListener("drop", r); return () => { window.removeEventListener("dragend", r); window.removeEventListener("drop", r); }; }, []);

  return { files, setFiles, filesRef, error, setError, remove, pick, dragging, dnd, onPaste:e => pasteRef.current(e) };
}

export function DropHint({ G, lang }) {
  const L = (es, en) => lang === "en" ? en : es;
  return <div aria-hidden="true" style={{ position:"absolute", top:6, left:"50%", transform:"translateX(-50%)", zIndex:5, pointerEvents:"none", padding:"5px 12px", borderRadius:999, fontSize:11, whiteSpace:"nowrap", background:G.surface, border:`1px solid ${G.border}`, color:G.textSec }}>{L("Suelta tu archivo para insertarlo", "Drop your file to insert it")}</div>;
}

export function AttachButtons({ lang, pick, compact, bare }) {
  const L = (es, en) => lang === "en" ? en : es;
  return <>
      <button type="button" style={{ ...bare, flexShrink:0, padding:compact ? "6px 5px" : "6px 2px" }} onClick={() => pick("image/*,video/*")} aria-label={L("Imagen o vídeo", "Image or video")}>{svg(<><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5L5 20"/></>)}{!compact && L("Imagen/vídeo", "Image/video")}</button>
      <button type="button" style={{ ...bare, flexShrink:0, padding:compact ? "6px 5px" : "6px 2px" }} onClick={() => pick("")} aria-label={L("Archivo", "File")}>{svg(<path d="m21 11.5-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/>)}{!compact && L("Archivo", "File")}</button>
  </>;
}
