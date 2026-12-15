// Contenido de un documento a pantalla completa. Lo comparten la previsualización del composer y el visor del Thread.
import { useState, useEffect } from "react";

const TEXT = /\.(txt|csv|md|json|log|xml|ya?ml)$/i, AUDIO = /\.(mp3|wav|ogg|m4a|aac|flac)$/i, MAX_TEXT = 1024 * 1024;
const extOf = n => (/\.([a-z0-9]+)$/i.exec(n || "")?.[1] || "file").toUpperCase().slice(0, 4);

// "pdf" | "text" | "audio" | null. El PDF solo si el navegador lo dibuja dentro de la página (Chrome en Android no).
export function previewKind(name, mime, size) {
  if (mime === "application/pdf" || (!mime && /\.pdf$/i.test(name))) return navigator.pdfViewerEnabled ? "pdf" : null;
  if (mime?.startsWith("audio/") || AUDIO.test(name)) return "audio";
  if ((mime?.startsWith("text/") || mime === "application/json" || TEXT.test(name)) && !(size > MAX_TEXT)) return "text";
  return null;
}

// `file`: Blob local (aún sin subir) · `url`: archivo publicado
export default function FilePreview({ G, lang, name, mime, size, file, url }) {
  const L = (es, en) => lang === "en" ? en : es;
  const local = file instanceof Blob ? file : null, kind = previewKind(name, mime, size);
  const [src, setSrc] = useState(null), [text, setText] = useState(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true, made = null;
    setSrc(null); setText(null); setFailed(false);
    if (kind === "text") (local ? local.text() : fetch(url).then(r => { if (!r.ok) throw new Error(); return r.text(); }))
      .then(t => alive && setText(t), () => alive && setFailed(true));
    else if (kind) {
      if (local) made = URL.createObjectURL(kind === "pdf" ? new Blob([local], { type:"application/pdf" }) : local);
      setSrc(made || url);
    }
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [local, url, kind]);
  const frame = { width:"100%", height:"100%", boxSizing:"border-box", padding:"72px 0 96px", display:"flex", alignItems:"center", justifyContent:"center" };

  if (kind === "pdf" && src) return <div style={frame}><iframe src={src} title={name} style={{ width:"min(100%, 1000px)", height:"100%", border:"none", background:"#fff" }}/></div>;
  if (kind === "audio" && src && !failed) return <div style={{ textAlign:"center", color:"#fff", padding:24, maxWidth:"100%" }}>
    <p style={{ fontSize:14, marginBottom:14, overflowWrap:"anywhere" }}>{name}</p><audio src={src} controls onError={() => setFailed(true)} style={{ maxWidth:"100%" }}/></div>;
  if (kind === "text" && !failed) return <div style={frame}>
    <pre data-nogesture={window.matchMedia("(pointer: fine)").matches ? "" : undefined} style={{ margin:0, width:"min(100%, 900px)", maxHeight:"100%", overflowY:"auto", overscrollBehavior:"contain", boxSizing:"border-box", padding:"0 18px", color:"#e7e9ea", fontSize:12, lineHeight:1.6, whiteSpace:"pre-wrap", overflowWrap:"anywhere", userSelect:"text" }}>{text ?? L("Cargando…","Loading…")}</pre></div>;

  return <div style={{ textAlign:"center", color:"#fff", padding:24, maxWidth:"100%" }}>
    <span style={{ display:"inline-block", fontSize:18, fontWeight:700, border:"1px solid rgba(255,255,255,0.35)", borderRadius:12, padding:"22px 18px", marginBottom:16 }}>{extOf(name)}</span>
    <p style={{ fontSize:14, overflowWrap:"anywhere" }}>{name}</p>
    <p style={{ fontSize:12, opacity:0.65, marginTop:6 }}>{L("Sin previsualización disponible","No preview available")}</p>
    {url && !local && <a href={url} target="_blank" rel="noopener noreferrer" style={{ display:"inline-block", marginTop:14, color:"#8ab4ff", fontSize:13 }}>{L("Abrir","Open")}</a>}
  </div>;
}
