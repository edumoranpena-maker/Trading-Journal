// Thread de un trade real. Copia de document/ThreadTab con el servicio, el almacén y la cola de Trades.
// Pestaña Thread: publicación inicial + updates (cronológicos) con imágenes, vídeos y previsualización de enlaces.
import { useState, useEffect, useCallback, useRef } from "react";
import { updatePost, deletePost, editPostFiles, cleanPendingFiles } from "../../services/tradeThreadService";
import { useResource } from "../../lib/backtestingStore";
import { tradeThreadsRes as threadsRes } from "../../lib/tradeThreadStore";
import { useOutbox, enqueue, retry, discard, uuid } from "../../lib/tradeThreadOutbox";
import { LinkifiedText, LinkPreviewCard, LinkExpandModal, usePreviewMap } from "../../lib/linkPreview";
import ThreadViewer from "../document/ThreadViewer";
import { useOverlay } from "../../lib/overlays";
import { confirmAction } from "../../lib/confirm";
import ThreadComposer, { extOf, sizeOf } from "../document/ThreadComposer";
import { openAndFocus, useComposerBack } from "../document/composerBack";
import { useAttachments, AttachButtons, DropHint } from "../document/useAttachments";
import ThreadAttachments from "../document/ThreadAttachments";
import MenuIcon from "../MenuIcon";
import { previewKind } from "../document/FilePreview";

// Menú ⋮ de cada publicación (Editar / Compartir / Eliminar).
function PostMenu({ G, lang, onEdit, onShare, onDelete }) {
  const [open, setOpen] = useState(false);
  useOverlay(open, () => setOpen(false));
  const item = { display:"flex", alignItems:"center", gap:10, width:"100%", textAlign:"left", background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:13, padding:"9px 12px" };
  return <div style={{ position:"relative", flexShrink:0 }}>
    <button type="button" aria-label={lang === "en" ? "Post options" : "Opciones de la publicación"} aria-haspopup="menu" onClick={() => setOpen(o => !o)} style={{ background:"none", border:"none", cursor:"pointer", color:G.textMuted, padding:"4px 6px", fontSize:18, lineHeight:1 }}>⋮</button>
    {open && <>
      <div onClick={() => setOpen(false)} style={{ position:"fixed", inset:0, zIndex:40 }}/>
      <div role="menu" style={{ position:"absolute", right:0, top:"100%", zIndex:41, minWidth:140, background:G.surface, border:`1px solid ${G.border}`, borderRadius:12, padding:6 }}>
        <button role="menuitem" type="button" style={{ ...item, color:G.textPrimary }} onClick={() => { setOpen(false); onEdit(); }}><MenuIcon name="edit"/>{lang === "en" ? "Edit" : "Editar"}</button>
        <button role="menuitem" type="button" style={{ ...item, color:G.textPrimary }} onClick={() => { setOpen(false); onShare(); }}><MenuIcon name="share"/>{lang === "en" ? "Share" : "Compartir"}</button>
        <button role="menuitem" type="button" style={{ ...item, color:G.red }} onClick={() => { setOpen(false); onDelete(); }}><MenuIcon name="trash"/>{lang === "en" ? "Delete" : "Eliminar"}</button>
      </div></>}
  </div>;
}

// Documentos publicados que se pueden ver a pantalla completa (el resto conserva Abrir / Descargar).
const canPreview = m => m.type === "file" && !!m.url && !!previewKind(m.file_name, m.mime_type, m.size_bytes);

// Publicación inicial (variant "initial": avatar + nombre) o update (variant "update": una línea de metadatos). Sin fondos.
function FileRow({ G, lang, m, onPreview }) {
  const link = { fontSize:12, color:G.blue, textDecoration:"none", padding:"4px 2px" };
  return <div style={{ display:"flex", alignItems:"center", gap:10, border:`1px solid ${G.border}`, borderRadius:10, padding:"8px 10px", marginTop:10 }}>
    <div role={onPreview ? "button" : undefined} tabIndex={onPreview ? 0 : undefined} onClick={onPreview} onKeyDown={e => { if (onPreview && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onPreview(); } }}
      aria-label={onPreview ? `${lang === "en" ? "Preview" : "Previsualizar"} ${m.file_name}` : undefined} style={{ flex:1, minWidth:0, display:"flex", alignItems:"center", gap:10, cursor:onPreview ? "zoom-in" : "default" }}>
    <span aria-hidden="true" style={{ fontSize:10, fontWeight:700, color:G.textSec, border:`1px solid ${G.border}`, borderRadius:6, padding:"5px 6px" }}>{extOf(m.file_name)}</span>
    <div style={{ flex:1, minWidth:0 }}><div style={{ fontSize:13, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{m.file_name}</div>
      <div style={{ fontSize:11, color:G.textMuted }}>{[m.mime_type, m.size_bytes && sizeOf(m.size_bytes)].filter(Boolean).join(" · ")}</div></div>
    </div>
    {!m.pending && <><a href={m.url} target="_blank" rel="noopener noreferrer" style={link}>{lang === "en" ? "Open" : "Abrir"}</a>
      <a href={`${m.url}${m.url.includes("?") ? "&" : "?"}download=${encodeURIComponent(m.file_name)}`} style={link}>{lang === "en" ? "Download" : "Descargar"}</a></>}
  </div>;
}

function Post({ G, lang, variant, entry, author, previews, op, onOpen, onEdit, onDelete }) {
  const L = (es, en) => lang === "en" ? en : es;
  const [editing, setEditing] = useState(false), [text, setText] = useState(entry.content), [busy, setBusy] = useState(false), [err, setErr] = useState(null);
  const visual = entry.media.filter(m => m.type === "image" || m.type === "video");
  const blocks = visual.reduce((out, m, n) => {   // imágenes seguidas comparten cuadrícula; cada vídeo va en su sitio
    const last = out[out.length - 1];
    if (m.type === "image" && last?.type === "image") last.items.push({ m, n }); else out.push({ type:m.type, items:[{ m, n }] });
    return out;
  }, []);
  const when = new Date(entry.created_at).toLocaleString(lang === "en" ? "en-US" : "es-ES", { day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit", hourCycle:"h23" })
    .replace(/\./g, "").replace(/[a-z]{3,}/i, m => m[0].toUpperCase() + m.slice(1).toLowerCase());   // 12 Dic 2026, 20:47
  const edited = entry.edited_at ? L("Editado", "Edited") : null;
  const Av = author.Avatar;
  const editRef = useRef(null), editBox = useRef(null);
  const att = useAttachments({ lang, rootRef:editBox, active:editing, disabled:busy });
  const original = useRef([]), newIds = useRef({});                  // adjuntos al empezar a editar e ids definitivos de los nuevos
  const canFiles = !entry.media.some(m => m.pending);                // aún sin confirmar en el servidor: solo texto
  const filesChanged = editing && canFiles && att.files.map(x => x.id).join() !== original.current.map(m => m.id).join();
  function startEdit() {
    original.current = canFiles ? entry.media : []; newIds.current = {};
    setText(entry.content); setErr(null); att.setError(null);
    att.setFiles(original.current.map(m => ({ id:m.id, kind:m.type, url:m.url, existing:true, file:{ name:m.file_name || "", type:m.mime_type || "", size:m.size_bytes || 0 } })));
    setEditing(true);
  }
  function closeEdit() {
    att.files.forEach(x => !x.existing && x.url && URL.revokeObjectURL(x.url));
    att.setFiles([]); setErr(null); setEditing(false);
  }
  const confirmEl = useComposerBack({ isOpen:editing, dirty:text !== entry.content || filesChanged, busy, onDiscard:closeEdit, inputRef:editRef, rootRef:editBox, G, lang });
  const [flash, setFlash] = useState(false);
  const status = op?.status;
  // Comparte el enlace directo a esta publicación (abre el Thread y se desplaza hasta ella).
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${window.location.origin}${window.location.pathname}?tab=thread#post-${entry.id}`;
    const excerpt = entry.content.length > 140 ? `${entry.content.slice(0, 140)}…` : entry.content;
    try {
      if (navigator.share) await navigator.share({ title:"DoersX", text:excerpt, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    } catch { /* el usuario canceló */ }
  }
  const statusEl = (status || flash) && <span role="status" style={{ display:"inline-flex", alignItems:"center", gap:8, flexWrap:"wrap", fontSize:11, color:status === "error" ? G.red : status === "publishing" ? G.textSec : G.accent }}>
    {status === "publishing" && <span aria-hidden="true" style={{ width:10, height:10, borderRadius:"50%", border:`2px solid ${G.border}`, borderTopColor:G.textSec, animation:"spin 0.8s linear infinite" }}/>}
    <span>{status === "publishing" ? L("Publicando…", "Publishing…") : status === "published" ? L("Publicado ✓", "Published ✓") : status === "error" ? op.error : L("Editado ✓", "Edited ✓")}</span>
    {status === "error" && <><button type="button" onClick={() => retry(op.id)} style={{ background:"none", border:"none", color:G.red, textDecoration:"underline", cursor:"pointer", fontSize:11, padding:0 }}>{L("Reintentar", "Retry")}</button>
      <button type="button" onClick={async () => { if (await confirmAction({ message:L("¿Descartar esta publicación y sus archivos?", "Discard this post and its files?"), confirmLabel:L("Descartar", "Discard") })) discard(op.id); }} style={{ background:"none", border:"none", color:G.textMuted, cursor:"pointer", fontSize:11, padding:0 }}>{L("Descartar", "Discard")}</button></>}
  </span>;
  const menu = status === "publishing" || status === "error" ? null : <PostMenu G={G} lang={lang} onEdit={() => openAndFocus(startEdit, editRef)} onShare={share} onDelete={onDelete}/>;

  const bare = { background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:12, padding:"6px 2px", color:G.textSec, display:"inline-flex", alignItems:"center", gap:6 };
  async function save() {
    if (!text.trim() && !(canFiles ? att.files.length : entry.media.length)) return setErr(L("La publicación no puede quedar vacía.", "The post cannot be empty."));
    const changes = filesChanged ? { original:original.current, items:att.files.map(x => ({ id:x.existing ? x.id : (newIds.current[x.id] ||= uuid()), kind:x.kind, existing:x.existing, file:x.file })) } : null;
    setErr(null); setBusy(true); const { error } = await onEdit(text.trim(), changes); setBusy(false);
    if (error) setErr(error); else { closeEdit(); setFlash(true); setTimeout(() => setFlash(false), 3000); }
  }
  return <article id={`post-${entry.id}`} style={{ padding:variant === "initial" ? "18px 0 8px" : 0 }}>
    {(status || flash) && variant === "initial" && <div style={{ marginBottom:8 }}>{statusEl}</div>}
    {variant === "initial"
      ? <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
          {Av && <Av src={author.avatar} size={36}/>}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:14, fontWeight:500, color:G.textPrimary }}>{author.name}</div>
            <div style={{ fontSize:11, color:G.textMuted, marginTop:2 }}><time dateTime={entry.created_at}>{when}</time>{edited && ` · ${edited}`}</div>
          </div>{menu}</div>
      : <div style={{ display:"flex", alignItems:"center", gap:8, minHeight:24, marginBottom:8 }}>
          <div style={{ flex:1, minWidth:0, fontSize:12, color:G.textMuted, letterSpacing:"0.02em" }}><time dateTime={entry.created_at}>{when}</time> {L("por", "by")} {author.name}{edited && ` · ${edited}`}{statusEl && <> · {statusEl}</>}</div>{menu}</div>}
    <div style={{ opacity:status === "publishing" ? 0.55 : 1, transition:"opacity 0.2s" }}>
    {editing
      ? <div ref={editBox} data-composer data-editing {...att.dnd} onPaste={att.onPaste} style={{ position:"relative" }}>{att.dragging && <DropHint G={G} lang={lang}/>}<textarea ref={editRef} aria-label={L("Editar texto", "Edit text")} value={text} onChange={e => setText(e.target.value)} rows={4} disabled={busy} style={{ width:"100%", background:G.bg, border:`1px solid ${G.border}`, borderRadius:10, padding:"10px 12px", color:G.textPrimary, fontSize:14, lineHeight:1.6, fontFamily:G.fontUI, fieldSizing:"content", resize:"vertical" }}/>
          {canFiles && <div style={{ pointerEvents:busy ? "none" : undefined, opacity:busy ? 0.55 : 1 }}>
            <ThreadAttachments G={G} lang={lang} files={att.files} setFiles={att.setFiles} onRemove={att.remove} bare={bare}/></div>}
          {(err || att.error) && <p role="alert" style={{ fontSize:11, color:G.red, marginTop:6 }}>{err || att.error}</p>}
          <div style={{ display:"flex", gap:12, alignItems:"center", justifyContent:"flex-end", marginTop:8 }}>
            {canFiles && <><fieldset disabled={busy} style={{ display:"flex", gap:6, border:"none", padding:0, margin:0 }}><AttachButtons lang={lang} pick={att.pick} compact bare={bare}/></fieldset><span style={{ flex:1 }}/></>}
            <button type="button" disabled={busy} onClick={closeEdit} style={{ background:"none", border:"none", color:G.textSec, cursor:"pointer", fontSize:12 }}>{L("Cancelar", "Cancel")}</button>
            <button type="button" disabled={busy} onClick={save} style={{ background:G.accent, color:G.bg, border:"none", borderRadius:7, padding:"8px 18px", fontWeight:600, fontSize:12, cursor:"pointer" }}>{busy ? L("Guardando…", "Saving…") : err ? L("Reintentar", "Retry") : L("Guardar", "Save")}</button></div></div>
      : entry.content && <p style={{ fontSize:15, lineHeight:1.65, whiteSpace:"pre-wrap", overflowWrap:"anywhere" }}><LinkifiedText G={G} text={entry.content}/></p>}
    {!(editing && canFiles) && blocks.map(({ type, items }) => { const count = items.length, odd = count >= 3 && count % 2 === 1;   // la última imagen ocupa el espacio que quedaría vacío
      return type === "video"
        ? <video key={items[0].m.id} src={items[0].m.url} controls playsInline preload="metadata" style={{ width:"100%", maxHeight:360, borderRadius:12, marginTop:12, background:"#000" }}/>
        : <div key={items[0].m.id} style={{ display:"grid", gridTemplateColumns:count === 1 ? "1fr" : "1fr 1fr", gap:6, marginTop:12 }}>{items.map(({ m, n }, k) =>
            <button key={m.id} type="button" onClick={() => onOpen("media", n)} aria-label={m.file_name || "Imagen"} style={{ padding:0, border:"none", background:G.surfaceHov, borderRadius:12, overflow:"hidden", cursor:"zoom-in", gridColumn:odd && k === count - 1 ? "1 / -1" : undefined }}>
              <img src={m.url} alt={m.file_name || ""} loading="lazy" style={{ width:"100%", height:count === 1 ? "auto" : 150, maxHeight:count === 1 ? 340 : 150, objectFit:"cover", display:"block" }}/></button>)}</div>; })}
    {!(editing && canFiles) && entry.media.filter(m => m.type === "file").map(m => <FileRow key={m.id} G={G} lang={lang} m={m} onPreview={canPreview(m) ? () => onOpen("file", entry.media.filter(canPreview).indexOf(m)) : undefined}/>)}
    {previews.length > 0 && <div style={{ display:"flex", gap:10, overflowX:"auto", marginTop:12, paddingBottom:4 }}>{previews.map(p => <LinkPreviewCard key={p.url} G={G} preview={p} onExpand={() => onOpen("link", previews.indexOf(p))}/>)}</div>}
    </div>
    {copied && <p role="status" style={{ fontSize:11, color:G.textSec, marginTop:6 }}>{L("Enlace copiado.", "Link copied.")}</p>}
    {confirmEl}
  </article>;
}

export default function TradeThreadTab({ G, lang, tradeId, author }) {
  const L = (es, en) => lang === "en" ? en : es;
  // El thread vive en lib/tradeThreadStore (cache-first): reabrir el trade no vuelve a pedirlo. undefined = sin cargar, null = sin publicaciones.
  const entry = useResource(threadsRes, tradeId), thread = entry.data;
  const setThread = useCallback(v => threadsRes.setData(tradeId, v), [tradeId]);
  const [localError, setError] = useState(null), error = localError || entry.error;
  const [adding, setAdding] = useState(false), [viewer, setViewer] = useState(null), [expanded, setExpanded] = useState(null);
  const composerRef = useRef(null);
  // Publicaciones en curso (cola global): se muestran en su sitio con su propio estado, aunque el Thread se desmonte y vuelva a montarse.
  const ops = useOutbox().filter(o => o.tradeId === tradeId), opById = Object.fromEntries(ops.map(o => [o.id, o]));
  const opEntry = o => ({ id:o.id, content:o.content, created_at:o.createdAt, edited_at:null, media:o.files.map(f => ({ id:f.id, type:f.kind, url:f.url, file_name:f.file.name, mime_type:f.file.type, size_bytes:f.file.size, pending:true })) });
  const pendingInitial = ops.find(o => o.kind === "initial");
  const initialEntry = thread || (pendingInitial ? { ...opEntry(pendingInitial), updates:[] } : null);
  const serverIds = new Set(thread ? thread.updates.map(u => u.id) : []);
  const updates = [...(thread ? thread.updates : []), ...ops.filter(o => o.kind === "update" && !serverIds.has(o.id)).map(opEntry)]
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));   // orden por momento de envío, no por orden de finalización
  const entries = initialEntry ? [{ id:"thread", e:initialEntry }, ...updates.map(u => ({ id:u.id, e:u }))] : [];
  const previewMap = usePreviewMap(entries.map(x => ({ id:x.id, text:x.e.content })));
  // Galería global: publicación inicial primero y después los updates, en el orden en que aparecen; se saltan los que no tienen multimedia.
  const gallery = { items:[], groups:[], at:{} };
  entries.forEach(({ id, e }) => {
    const visual = e.media.filter(m => m.type === "image" || m.type === "video"), docs = e.media.filter(canPreview), links = previewMap[id] || [];
    if (!(visual.length || docs.length || links.length)) return;   // publicaciones sin multimedia: se saltan
    gallery.at[id] = { start:gallery.items.length, visual:visual.length, docs:docs.length };
    gallery.items.push(...visual.map(m => ({ type:m.type, url:m.url, name:m.file_name })), ...docs.map(m => ({ type:"file", url:m.url, name:m.file_name, mime:m.mime_type, size:m.size_bytes })), ...links.map(p => ({ type:"link", preview:p })));
    gallery.groups.push({ id, start:gallery.at[id].start, count:visual.length + docs.length + links.length, text:e.content });
  });
  const openViewer = (id, type, n) => { const a = gallery.at[id]; if (a) setViewer(a.start + (type === "media" ? n : type === "file" ? a.visual + n : a.visual + a.docs + n)); };
  const load = useCallback(() => { setError(null); return threadsRes.load(tradeId, { force:true }); }, [tradeId]);   // recarga explícita (tras publicar, editar o reintentar)
  useEffect(() => { cleanPendingFiles(); }, []);
  const jumped = useRef(false);   // enlace compartido: ir a la publicación una sola vez
  useEffect(() => {
    if (!thread || jumped.current || !window.location.hash.startsWith("#post-")) return;
    jumped.current = true;
    const el = document.getElementById(window.location.hash.slice(1));
    const tabs = document.querySelector('nav[aria-label="Pestañas del documento"], nav[aria-label="Document tabs"]');
    if (el) window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - (tabs?.getBoundingClientRect().bottom || 0) - 8);
  }, [thread]);
  const publishedKey = ops.filter(o => o.status === "published").map(o => o.id).join();
  useEffect(() => { if (publishedKey) load(); }, [publishedKey, load]);   // al terminar un envío se trae la versión guardada

  const bare = { background:"none", border:"none", cursor:"pointer", fontFamily:G.fontUI, fontSize:13, padding:"8px 0", color:G.accent };
  if (thread === undefined) return error
    ? <div style={{ padding:"20px 0" }}><p role="alert" style={{ color:G.red, fontSize:12, marginBottom:10 }}>{error}</p><button type="button" style={bare} onClick={load}>{L("Reintentar", "Retry")}</button></div>
    : <p role="status" style={{ fontSize:12, color:G.textSec, padding:"20px 0" }}>{L("Cargando Thread…", "Loading Thread…")}</p>;

  const publishInitial = payload => { enqueue({ kind:"initial", tradeId, ...payload }); };
  const publishUpdate = payload => {   // no bloquea: se pueden redactar y enviar varios seguidos
    const minTs = Math.max(0, ...[initialEntry, ...updates].map(e => new Date(e.created_at).getTime()));
    enqueue({ kind:"update", tradeId, threadId:initialEntry.id, minTs, ...payload }); setAdding(false);
  };
  const common = { G, lang, author };
  const editPost = (kind, id) => async (content, changes) => {   // solo texto: como siempre; con cambios de adjuntos: transacción
    const { error } = changes ? await editPostFiles({ tradeId, kind, id, content, ...changes }) : await updatePost(kind, id, content);
    if (!error || changes) await load();                          // si falló sin respuesta, mostrar lo que hay realmente
    return { error };
  };
  const removePost = (kind, entry) => async () => {
    const n = kind === "thread" ? thread.updates.length : 0;
    const q = kind === "update" ? L("¿Eliminar este update y sus archivos?", "Delete this update and its files?")
      : n ? L(`¿Eliminar la publicación inicial? También se ${n === 1 ? "eliminará su update" : `eliminarán sus ${n} updates`} y todos sus archivos.`, `Delete the initial post? Its ${n === 1 ? "update" : `${n} updates`} and all files will be deleted too.`) : L("¿Eliminar la publicación y sus archivos?", "Delete the post and its files?");
    if (!(await confirmAction({ message:q, confirmLabel:L("Eliminar", "Delete") }))) return;
    const paths = (kind === "thread" ? [...entry.media, ...entry.updates.flatMap(u => u.media)] : entry.media).map(m => m.storage_path);
    const { error } = await deletePost(kind, entry.id, paths);
    if (error) return setError(error);
    if (kind === "thread") setThread(null); else await load();
  };

  return <div style={{ paddingTop:8 }}>
    {error && <p role="alert" style={{ color:G.red, fontSize:12, margin:"8px 0" }}>{error}</p>}
    {!initialEntry
      ? <><p style={{ fontSize:13, color:G.textSec, padding:"16px 0 4px" }}>{L("Este trade aún no tiene publicaciones", "This trade has no posts yet")}</p>
          <ThreadComposer {...common} onExpand={setExpanded} draftId={`thread:${tradeId}:initial`} placeholder={L("Escribe la publicación inicial…", "Write the initial post…")} submitLabel={L("Publicar", "Publish")} onPublish={publishInitial}/></>
      : <>
          <Post {...common} variant="initial" entry={initialEntry} op={opById[initialEntry.id]} previews={previewMap.thread || []} onOpen={(t, n) => openViewer("thread", t, n)} onEdit={editPost("thread", initialEntry.id)} onDelete={removePost("thread", thread)}/>
          {updates.length > 0 && <>
            <div style={{ display:"flex", alignItems:"center", gap:12, padding:"22px 0 16px" }}>
              <span style={{ fontSize:13, fontWeight:600 }}>Updates</span>
              <span aria-hidden="true" style={{ flex:1, height:1, background:`linear-gradient(90deg, ${G.borderHov}, transparent)` }}/>
            </div>
            <ol style={{ listStyle:"none", padding:0, margin:0 }}>{updates.map((u, i) => { const last = i === updates.length - 1;
              return <li key={u.id} style={{ position:"relative", paddingLeft:26, paddingBottom:last ? 4 : 26 }}>
                <span aria-hidden="true" data-node style={{ position:"absolute", left:3, top:8, width:9, height:9, boxSizing:"border-box", borderRadius:"50%", background:G.bg, border:`2px solid ${G.textSec}` }}/>
                <span aria-hidden="true" data-line style={{ position:"absolute", left:7, top:19, width:1, ...(last ? { height:56, background:`linear-gradient(to bottom, ${G.borderHov}, transparent)` } : { bottom:-7, background:`linear-gradient(to bottom, ${G.borderHov}, ${G.border})` }) }}/>
                <Post {...common} variant="update" entry={u} op={opById[u.id]} previews={previewMap[u.id] || []} onOpen={(t, n) => openViewer(u.id, t, n)} onEdit={editPost("update", u.id)} onDelete={removePost("update", u)}/>
              </li>; })}</ol></>}
          {adding
            ? <ThreadComposer {...common} aboveKeyboard inputRef={composerRef} onExpand={setExpanded} draftId={`thread:${tradeId}:update`} placeholder={L("Escribe un update…", "Write an update…")} submitLabel={L("Publicar", "Publish")} onPublish={publishUpdate} onCancel={() => setAdding(false)}/>
            : <div style={{ paddingTop:10 }}><button type="button" style={bare} onClick={() => openAndFocus(() => setAdding(true), composerRef)}>+ {L("Añadir update", "Add update")}</button></div>}
        </>}
    {viewer !== null && gallery.items[viewer] && <ThreadViewer G={G} lang={lang} items={gallery.items} groups={gallery.groups} start={viewer} onClose={() => setViewer(null)}/>}
    <LinkExpandModal G={G} lang={lang} preview={expanded} onClose={() => setExpanded(null)}/>
  </div>;
}
