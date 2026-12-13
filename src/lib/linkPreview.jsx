// Detección de enlaces y previsualizaciones (mismo mecanismo que Planation): las previsualizaciones se calculan al mostrar
// el texto y no se guardan. YouTube, TikTok y X usan su oEmbed; el resto, metadatos Open Graph vía proxy público.
import { useState, useEffect } from "react";
import { useOverlay } from "./overlays";

const URL_RE = /https?:\/\/[^\s"<>]+/g;
export const extractUrls = text => [...new Set((text || "").match(URL_RE) || [])].slice(0, 5);
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const LABELS = { youtube:"YouTube", gdrive:"Google Drive", instagram:"Instagram", tiktok:"TikTok", x:"X", facebook:"Facebook", web:"Web" };

function platformOf(url) {
  const h = hostOf(url).toLowerCase();
  if (["youtube.com", "m.youtube.com", "youtu.be"].includes(h)) return "youtube";
  if (["drive.google.com", "docs.google.com"].includes(h)) return "gdrive";
  if (h === "instagram.com" || h.endsWith(".instagram.com")) return "instagram";
  if (h === "tiktok.com" || h.endsWith(".tiktok.com")) return "tiktok";
  if (h === "x.com" || h === "twitter.com") return "x";
  if (h === "facebook.com" || h === "fb.watch" || h.endsWith(".facebook.com")) return "facebook";
  return "web";
}
function youTubeId(url) {
  try { const u = new URL(url), h = u.hostname.replace(/^www\./, "");
    if (h === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (u.pathname === "/watch") return u.searchParams.get("v");
    return u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/)?.[1] || null; } catch { return null; }
}
function driveId(url) {
  try { const u = new URL(url); return u.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || u.searchParams.get("id") || u.pathname.match(/\/d\/([^/]+)/)?.[1] || null; } catch { return null; }
}
const timeout = () => ({ signal:AbortSignal.timeout(4000) });
async function ogMeta(url) {
  const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`, timeout());
  const doc = new DOMParser().parseFromString((await res.json()).contents, "text/html");
  const m = p => doc.querySelector(`meta[property="${p}"]`)?.content || doc.querySelector(`meta[name="${p}"]`)?.content || "";
  return { title:m("og:title") || doc.title || "", desc:m("og:description") || m("description"), image:m("og:image"), site:m("og:site_name") };
}
async function oembed(endpoint, url) { const r = await fetch(`${endpoint}${encodeURIComponent(url)}`, timeout()); if (!r.ok) throw new Error("oembed"); return r.json(); }

const cache = {};
async function previewOf(url) {
  const platform = platformOf(url), site = LABELS[platform];
  const base = { url, platform, site:platform === "web" ? hostOf(url) : site, title:url, desc:"", image:"", author:"", embed:null };
  try {
    if (platform === "youtube") {
      const id = youTubeId(url); const b = { ...base, title:"Video de YouTube", image:id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "", embed:id ? `https://www.youtube.com/embed/${id}` : null };
      try { const d = await oembed("https://www.youtube.com/oembed?format=json&url=", url); return { ...b, title:d.title || b.title, author:d.author_name || "", image:d.thumbnail_url || b.image }; } catch { return b; }
    }
    if (platform === "gdrive") { const id = driveId(url); return { ...base, title:"Archivo de Google Drive", image:id ? `https://drive.google.com/thumbnail?id=${id}&sz=w640` : "", embed:id ? `https://drive.google.com/file/d/${id}/preview` : null }; }
    if (platform === "tiktok") { const d = await oembed("https://www.tiktok.com/oembed?url=", url); return { ...base, title:d.title || "Video de TikTok", author:d.author_name || "", image:d.thumbnail_url || "" }; }
    if (platform === "x") { const d = await oembed("https://publish.twitter.com/oembed?omit_script=true&url=", url); let image = ""; try { image = (await ogMeta(url)).image; } catch { /* opcional */ } return { ...base, title:"Publicación en X", author:d.author_name || "", image }; }
    const og = await ogMeta(url);
    return { ...base, title:og.title || (platform === "web" ? url : `Publicación en ${site}`), desc:og.desc, image:og.image, site:og.site || base.site };
  } catch { return base; }   // sin previsualización: el enlace sigue siendo utilizable
}

export function useLinkPreviews(text, delay = 400) {
  const [previews, setPreviews] = useState([]);
  useEffect(() => {
    const urls = extractUrls(text); let live = true;
    if (!urls.length) { setPreviews([]); return; }
    const t = setTimeout(async () => {
      const all = await Promise.all(urls.map(async u => cache[u] || (cache[u] = await previewOf(u))));
      if (live) setPreviews(all);
    }, delay);
    return () => { live = false; clearTimeout(t); };
  }, [text, delay]);
  return previews;
}

export function LinkifiedText({ G, text }) {
  const parts = (text || "").split(URL_RE), urls = (text || "").match(URL_RE) || [];
  return <>{parts.map((p, i) => <span key={i}>{p}{urls[i] && <a href={urls[i]} target="_blank" rel="noopener noreferrer" style={{ color:G.blue, overflowWrap:"anywhere" }}>{urls[i]}</a>}</span>)}</>;
}

export function LinkPreviewCard({ G, preview, onExpand }) {
  return <button type="button" onClick={() => onExpand(preview)} style={{ flex:"0 0 220px", textAlign:"left", background:G.surface, border:`1px solid ${G.border}`, borderRadius:14, overflow:"hidden", cursor:"pointer", color:G.textPrimary, fontFamily:G.fontUI, padding:0 }}>
    <div style={{ position:"relative", height:preview.image ? 100 : 48, background:G.surfaceHov }}>
      {preview.image && <img src={preview.image} alt="" onError={e => { e.currentTarget.style.display = "none"; }} style={{ width:"100%", height:100, objectFit:"cover", display:"block" }}/>}
      {preview.embed && <span aria-hidden="true" style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}><span style={{ width:32, height:32, borderRadius:"50%", background:"rgba(0,0,0,0.55)", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12 }}>▶</span></span>}
    </div>
    <div style={{ padding:"9px 11px 10px" }}>
      <div style={{ fontSize:12, fontWeight:700, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden", overflowWrap:"anywhere" }}>{preview.title}</div>
      {preview.desc && <div style={{ fontSize:11, color:G.textMuted, marginTop:3, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{preview.desc}</div>}
      <div style={{ fontSize:11, color:G.blue, marginTop:5, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>↗ {preview.author ? `${preview.site} · ${preview.author}` : preview.site}</div>
    </div>
  </button>;
}

// Contenido ampliado de una previsualización (vídeo/archivo incrustado, texto y enlace original).
export function LinkPane({ G, lang, preview, onClose }) {
  return <>
    {preview.embed ? <div style={{ position:"relative", aspectRatio:"16/9", background:"#000" }}>
        <iframe src={preview.embed} title={preview.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen style={{ position:"absolute", inset:0, width:"100%", height:"100%", border:"none" }}/></div>
      : preview.image && <img src={preview.image} alt="" onError={e => { e.currentTarget.style.display = "none"; }} style={{ width:"100%", maxHeight:220, objectFit:"cover", display:"block" }}/>}
    <div style={{ padding:"16px 18px 20px" }}>
      <p style={{ fontSize:16, fontWeight:800, lineHeight:1.35, overflowWrap:"anywhere" }}>{preview.title}</p>
      {preview.author && <p style={{ fontSize:12.5, color:G.textMuted, marginTop:3 }}>{preview.author}</p>}
      {preview.desc && <p style={{ fontSize:13, color:G.textMuted, lineHeight:1.6, marginTop:8 }}>{preview.desc}</p>}
      <div style={{ display:"flex", gap:8, marginTop:14 }}>
        <a href={preview.url} target="_blank" rel="noopener noreferrer" style={{ flex:1, textAlign:"center", padding:"11px 0", borderRadius:12, background:G.accent, color:G.bg, fontWeight:700, fontSize:13, textDecoration:"none" }}>{lang === "en" ? "Open in" : "Abrir en"} {LABELS[preview.platform] || (lang === "en" ? "browser" : "el navegador")} ↗</a>
        {onClose && <button type="button" onClick={onClose} aria-label="Cerrar" style={{ width:42, borderRadius:12, border:`1px solid ${G.border}`, background:"none", color:G.textMuted, cursor:"pointer" }}>✕</button>}
      </div>
    </div>
  </>;
}

// Expansión de una previsualización (usada por el Composer): ventana con el contenido ampliado.
export function LinkExpandModal({ G, lang, preview, onClose }) {
  useOverlay(!!preview, onClose);
  if (!preview) return null;
  return <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:2000, background:"rgba(0,0,0,0.85)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
    <div role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} style={{ width:"100%", maxWidth:560, maxHeight:"90vh", overflowY:"auto", background:G.surface, border:`1px solid ${G.border}`, borderRadius:22 }}>
      <LinkPane G={G} lang={lang} preview={preview} onClose={onClose}/>
    </div>
  </div>;
}

// Previsualizaciones de varias publicaciones a la vez ({ id: [preview] }); comparte la caché con useLinkPreviews.
export function usePreviewMap(list) {
  const key = JSON.stringify(list.map(x => [x.id, extractUrls(x.text)]));
  const [map, setMap] = useState({});
  useEffect(() => {
    let live = true;
    (async () => { const out = {}; for (const { id, text } of list) out[id] = await Promise.all(extractUrls(text).map(async u => cache[u] || (cache[u] = await previewOf(u)))); if (live) setMap(out); })();
    return () => { live = false; };
  }, [key]);
  return map;
}
