// Pestaña Thread: publicación inicial + updates (cronológicos) con imágenes, vídeos y previsualización de enlaces.
import { useState, useEffect, useCallback, useRef } from "react";
import { fetchThread, createThread, addUpdate, updatePost, deletePost } from "../../services/backtestingThreadService";
import { LinkifiedText, LinkPreviewCard, LinkExpandModal, usePreviewMap } from "../../lib/linkPreview";
import ThreadViewer from "./ThreadViewer";
import { useOverlay } from "../../lib/overlays";
import ThreadComposer from "./ThreadComposer";

// Menú ⋮ de cada publicación (Editar / Eliminar).
function PostMenu({ G, lang, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  useOverlay(open, () => setOpen(false));
  const item = { display:"block", width:"100%", textAlign:"left", background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:13, padding:"9px 12px" };
  return <div style={{ position:"relative", flexShrink:0 }}>
    <button type="button" aria-label={lang === "en" ? "Post options" : "Opciones de la publicación"} aria-haspopup="menu" onClick={() => setOpen(o => !o)} style={{ background:"none", border:"none", cursor:"pointer", color:G.textMuted, padding:"4px 6px", fontSize:18, lineHeight:1 }}>⋮</button>
    {open && <>
      <div onClick={() => setOpen(false)} style={{ position:"fixed", inset:0, zIndex:40 }}/>
      <div role="menu" style={{ position:"absolute", right:0, top:"100%", zIndex:41, minWidth:140, background:G.surface, border:`1px solid ${G.border}`, borderRadius:12, padding:6 }}>
        <button role="menuitem" type="button" style={{ ...item, color:G.textPrimary }} onClick={() => { setOpen(false); onEdit(); }}>{lang === "en" ? "Edit" : "Editar"}</button>
        <button role="menuitem" type="button" style={{ ...item, color:G.red }} onClick={() => { setOpen(false); onDelete(); }}>{lang === "en" ? "Delete" : "Eliminar"}</button>
      </div></>}
  </div>;
}

// Publicación inicial (variant "initial": avatar + nombre) o update (variant "update": una línea de metadatos). Sin fondos.
function Post({ G, lang, variant, entry, author, previews, onOpen, onEdit, onDelete }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [editing, setEditing] = useState(false), [text, setText] = useState(entry.content), [busy, setBusy] = useState(false), [err, setErr] = useState(null);
  const images = entry.media.filter(m => m.type === "image"), videos = entry.media.filter(m => m.type === "video");
  const when = new Date(entry.created_at).toLocaleString(lang === "en" ? "en-US" : "es-ES", { day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" }).toUpperCase();
  const edited = entry.edited_at ? L("Editado", "Edited") : null;
  const Av = author.Avatar;
  const menu = <PostMenu G={G} lang={lang} onEdit={() => { setText(entry.content); setErr(null); setEditing(true); }} onDelete={onDelete}/>;
  const odd = images.length >= 3 && images.length % 2 === 1;   // la última imagen ocupa el espacio que quedaría vacío

  async function save() {
    if (!text.trim() && !entry.media.length) return setErr(L("La publicación no puede quedar vacía.", "The post cannot be empty."));
    setBusy(true); const { error } = await onEdit(text.trim()); setBusy(false);
    if (error) setErr(error); else setEditing(false);
  }
  return <article style={{ padding:variant === "initial" ? "18px 0 8px" : 0 }}>
    {variant === "initial"
      ? <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
          {Av && <Av src={author.avatar} size={36}/>}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:14, fontWeight:500, color:G.textPrimary }}>{author.name}</div>
            <div style={{ fontSize:11, color:G.textMuted, marginTop:2 }}><time dateTime={entry.created_at}>{when}</time>{edited && ` · ${edited}`}</div>
          </div>{menu}</div>
      : <div style={{ display:"flex", alignItems:"center", gap:8, minHeight:24, marginBottom:8 }}>
          <div style={{ flex:1, minWidth:0, fontSize:12, color:G.textMuted, letterSpacing:"0.02em" }}><time dateTime={entry.created_at}>{when}</time> {L("por", "by")} {author.name}{edited && ` · ${edited}`}</div>{menu}</div>}
    {editing
      ? <div><textarea aria-label={L("Editar texto", "Edit text")} value={text} onChange={e => setText(e.target.value)} rows={4} disabled={busy} style={{ width:"100%", background:G.bg, border:`1px solid ${G.border}`, borderRadius:10, padding:"10px 12px", color:G.textPrimary, fontSize:14, lineHeight:1.6, fontFamily:G.fontUI, fieldSizing:"content", resize:"vertical" }}/>
          {err && <p role="alert" style={{ fontSize:11, color:G.red, marginTop:6 }}>{err}</p>}
          <div style={{ display:"flex", gap:12, justifyContent:"flex-end", marginTop:8 }}>
            <button type="button" disabled={busy} onClick={() => setEditing(false)} style={{ background:"none", border:"none", color:G.textSec, cursor:"pointer", fontSize:12 }}>{L("Cancelar", "Cancel")}</button>
            <button type="button" disabled={busy} onClick={save} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"8px 18px", fontWeight:600, fontSize:12, cursor:"pointer" }}>{busy ? L("Guardando…", "Saving…") : L("Guardar", "Save")}</button></div></div>
      : entry.content && <p style={{ fontSize:15, lineHeight:1.65, whiteSpace:"pre-wrap", overflowWrap:"anywhere" }}><LinkifiedText G={G} text={entry.content}/></p>}
    {images.length > 0 && <div style={{ display:"grid", gridTemplateColumns:images.length === 1 ? "1fr" : "1fr 1fr", gap:6, marginTop:12 }}>{images.map((m, n) =>
      <button key={m.id} type="button" onClick={() => onOpen("image", n)} aria-label={m.file_name || "Imagen"} style={{ padding:0, border:"none", background:G.surfaceHov, borderRadius:12, overflow:"hidden", cursor:"zoom-in", gridColumn:odd && n === images.length - 1 ? "1 / -1" : undefined }}>
        <img src={m.url} alt={m.file_name || ""} loading="lazy" style={{ width:"100%", height:images.length === 1 ? "auto" : 150, maxHeight:images.length === 1 ? 340 : 150, objectFit:"cover", display:"block" }}/></button>)}</div>}
    {videos.map(m => <video key={m.id} src={m.url} controls playsInline preload="metadata" style={{ width:"100%", maxHeight:360, borderRadius:12, marginTop:12, background:"#000" }}/>)}
    {previews.length > 0 && <div style={{ display:"flex", gap:10, overflowX:"auto", marginTop:12, paddingBottom:4 }}>{previews.map(p => <LinkPreviewCard key={p.url} G={G} preview={p} onExpand={() => onOpen("link", previews.indexOf(p))}/>)}</div>}
  </article>;
}

export default function ThreadTab({ G, lang, tradeId, author }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [thread, setThread] = useState(undefined), [error, setError] = useState(null);
  const [adding, setAdding] = useState(false), [viewer, setViewer] = useState(null), [expanded, setExpanded] = useState(null);
  const entries = thread ? [{ id:"thread", e:thread }, ...thread.updates.map(u => ({ id:u.id, e:u }))] : [];
  const previewMap = usePreviewMap(entries.map(x => ({ id:x.id, text:x.e.content })));
  // Galería global: publicación inicial primero y después los updates, en el orden en que aparecen; se saltan los que no tienen multimedia.
  const gallery = { items:[], groups:[], at:{} };
  entries.forEach(({ id, e }) => {
    const imgs = e.media.filter(m => m.type === "image"), vids = e.media.filter(m => m.type === "video"), links = previewMap[id] || [];
    if (!(imgs.length || vids.length || links.length)) return;   // publicaciones sin multimedia: se saltan
    gallery.at[id] = { start:gallery.items.length, imgs:imgs.length, vids:vids.length };
    gallery.items.push(...imgs.map(m => ({ type:"image", url:m.url, name:m.file_name })), ...vids.map(m => ({ type:"video", url:m.url })), ...links.map(p => ({ type:"link", preview:p })));
    gallery.groups.push({ id, start:gallery.at[id].start, count:imgs.length + vids.length + links.length, text:e.content });
  });
  const openViewer = (id, type, n) => { const a = gallery.at[id]; if (a) setViewer(a.start + (type === "image" ? n : type === "video" ? a.imgs + n : a.imgs + a.vids + n)); };
  const load = useCallback(async () => { setError(null); const { data, error } = await fetchThread(tradeId); if (error) setError(error); else setThread(data); }, [tradeId]);
  useEffect(() => { load(); }, [load]);

  const bare = { background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:13, padding:"8px 0", color:G.accent };
  if (thread === undefined) return error
    ? <div style={{ padding:"20px 0" }}><p role="alert" style={{ color:G.red, fontSize:12, marginBottom:10 }}>{error}</p><button type="button" style={bare} onClick={load}>{L("Reintentar", "Retry")}</button></div>
    : <p role="status" style={{ fontSize:12, color:G.textSec, padding:"20px 0" }}>{L("Cargando Thread…", "Loading Thread…")}</p>;

  const publishInitial = async payload => { const { data, error } = await createThread(tradeId, payload); if (error) return { error }; setThread({ ...data, media:[], updates:[] }); await load(); return {}; };
  const publishUpdate = async payload => { const { error } = await addUpdate(tradeId, thread.id, payload); if (error) return { error }; setAdding(false); await load(); return {}; };
  const common = { G, lang, author };
  const editPost = (kind, id) => async content => { const { error } = await updatePost(kind, id, content); if (!error) await load(); return { error }; };
  const removePost = (kind, entry) => async () => {
    const n = kind === "thread" ? thread.updates.length : 0;
    const q = kind === "update" ? L("¿Eliminar este update y sus archivos?", "Delete this update and its files?")
      : n ? L(`¿Eliminar la publicación inicial? También se ${n === 1 ? "eliminará su update" : `eliminarán sus ${n} updates`} y todos sus archivos.`, `Delete the initial post? Its ${n === 1 ? "update" : `${n} updates`} and all files will be deleted too.`) : L("¿Eliminar la publicación y sus archivos?", "Delete the post and its files?");
    if (!window.confirm(q)) return;
    const paths = (kind === "thread" ? [...entry.media, ...entry.updates.flatMap(u => u.media)] : entry.media).map(m => m.storage_path);
    const { error } = await deletePost(kind, entry.id, paths);
    if (error) return setError(error);
    if (kind === "thread") setThread(null); else await load();
  };

  return <div style={{ paddingTop:8 }}>
    {error && <p role="alert" style={{ color:G.red, fontSize:12, margin:"8px 0" }}>{error}</p>}
    {thread === null
      ? <><p style={{ fontSize:13, color:G.textSec, padding:"16px 0 4px" }}>{L("Este trade aún no tiene publicación inicial. Es el contenido principal del hilo y se crea una sola vez.", "This trade has no initial post yet. It is the main content of the thread and is created once.")}</p>
          <ThreadComposer {...common} onExpand={setExpanded} draftId={`thread:${tradeId}:initial`} placeholder={L("Escribe la publicación inicial…", "Write the initial post…")} submitLabel={L("Publicar", "Publish")} onPublish={publishInitial}/></>
      : <>
          <Post {...common} variant="initial" entry={thread} previews={previewMap.thread || []} onOpen={(t, n) => openViewer("thread", t, n)} onEdit={editPost("thread", thread.id)} onDelete={removePost("thread", thread)}/>
          {thread.updates.length > 0 && <>
            <div style={{ display:"flex", alignItems:"center", gap:12, padding:"22px 0 16px" }}>
              <span style={{ fontSize:13, fontWeight:600 }}>Updates</span>
              <span aria-hidden="true" style={{ flex:1, height:1, background:`linear-gradient(90deg, ${G.borderHov}, transparent)` }}/>
            </div>
            <ol style={{ listStyle:"none", padding:0, margin:0 }}>{thread.updates.map((u, i) => { const last = i === thread.updates.length - 1;
              return <li key={u.id} style={{ position:"relative", paddingLeft:26, paddingBottom:last ? 4 : 26 }}>
                <span aria-hidden="true" data-node style={{ position:"absolute", left:3, top:8, width:9, height:9, boxSizing:"border-box", borderRadius:"50%", background:G.bg, border:`2px solid ${G.textSec}` }}/>
                <span aria-hidden="true" data-line style={{ position:"absolute", left:7, top:19, width:1, ...(last ? { height:56, background:`linear-gradient(to bottom, ${G.borderHov}, transparent)` } : { bottom:-7, background:`linear-gradient(to bottom, ${G.borderHov}, ${G.border})` }) }}/>
                <Post {...common} variant="update" entry={u} previews={previewMap[u.id] || []} onOpen={(t, n) => openViewer(u.id, t, n)} onEdit={editPost("update", u.id)} onDelete={removePost("update", u)}/>
              </li>; })}</ol></>}
          {adding
            ? <ThreadComposer {...common} onExpand={setExpanded} draftId={`thread:${tradeId}:update`} placeholder={L("Escribe un update…", "Write an update…")} submitLabel={L("Publicar update", "Publish update")} onPublish={publishUpdate} onCancel={() => setAdding(false)}/>
            : <div style={{ paddingTop:10 }}><button type="button" style={bare} onClick={() => setAdding(true)}>+ {L("Añadir update", "Add update")}</button></div>}
        </>}
    {viewer !== null && gallery.items[viewer] && <ThreadViewer G={G} lang={lang} items={gallery.items} groups={gallery.groups} start={viewer} onClose={() => setViewer(null)}/>}
    <LinkExpandModal G={G} lang={lang} preview={expanded} onClose={() => setExpanded(null)}/>
  </div>;
}
