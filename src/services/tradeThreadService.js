// Thread de un TRADE REAL (separado de Backtesting): publicación inicial + updates, con imágenes, vídeos y archivos.
// Bucket PRIVADO `trades-media`: rutas {user_id}/{trade_id}/..., y las URLs se firman al leer (caducan).
import { supabase } from "../lib/supabaseClient";

const BUCKET = "trades-media", MAX_MB = 50, SIGN_SECONDS = 4 * 3600;
const fail = e => ({ data:null, error:/relation .* does not exist|Could not find the table|Bucket not found|find the function/i.test(e?.message || "") ? "Falta ejecutar supabase/migrations/030_trade_threads.sql" : (e?.message || String(e)) });
const uid = async () => { const { data } = await supabase.auth.getSession(); const id = data.session?.user?.id; if (!id) throw new Error("Sesión no iniciada."); return id; };
// Bucket privado: cada archivo se lee con una URL firmada temporal (se guarda en `url` solo en memoria, nunca en la base).
async function sign(rows) {
  if (!rows.length) return rows;
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(rows.map(r => r.storage_path), SIGN_SECONDS);
  const by = new Map((data || []).map(x => [x.path, x.signedUrl]));
  return rows.map(r => ({ ...r, url:by.get(r.storage_path) || "" }));
}
const removeFiles = paths => paths.length ? supabase.storage.from(BUCKET).remove(paths).catch(() => {}) : Promise.resolve();

export async function fetchThread(tradeId) {
  try {
    const { data:thread, error } = await supabase.from("trade_threads").select("*").eq("trade_id", tradeId).maybeSingle();
    if (error) throw error;
    if (!thread) return { data:null, error:null };
    const { data:updates, error:e2 } = await supabase.from("trade_thread_updates").select("*").eq("thread_id", thread.id).order("created_at", { ascending:true });
    if (e2) throw e2;
    const ids = (updates || []).map(u => u.id);
    const [m1, m2] = await Promise.all([
      supabase.from("trade_thread_media").select("*").eq("thread_id", thread.id).order("created_at", { ascending:true }),
      ids.length ? supabase.from("trade_thread_media").select("*").in("update_id", ids).order("created_at", { ascending:true }) : { data:[] },
    ]);
    if (m1.error || m2.error) throw m1.error || m2.error;
    const [sm1, sm2] = [await sign(m1.data || []), await sign(m2.data || [])];
    return { data:{ ...thread, media:sm1, updates:(updates || []).map(u => ({ ...u, media:sm2.filter(m => m.update_id === u.id) })) }, error:null };
  } catch (e) { return fail(e); }
}

// Publica una operación del outbox (publicación inicial o update) de forma idempotente: los ids, la fecha y las rutas de
// los archivos los fija el cliente, así que reintentar tras un fallo parcial nunca crea duplicados.
export async function publishOp(op) {
  const uploaded = [];
  try {
    const folder = `${await uid()}/${op.tradeId}/${op.kind === "initial" ? "thread" : "updates"}`;
    for (const [i, f] of op.files.entries()) {
      const ext = (f.file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
      const path = `${folder}/${op.id}-${f.id}.${ext}`;
      const { data, error } = await supabase.storage.from(BUCKET).upload(path, f.file, { upsert:true, cacheControl:"3600", contentType:f.file.type || "application/octet-stream" });
      if (error) throw error;
      uploaded.push({ id:f.id, type:f.kind, url:"", storage_path:data.path, file_name:f.file.name, mime_type:f.file.type || null, size_bytes:f.file.size, created_at:new Date(Date.parse(op.createdAt) + i).toISOString() });   // conserva el orden del composer
    }
    const initial = op.kind === "initial";
    const row = initial ? { id:op.id, trade_id:op.tradeId, content:op.content, created_at:op.createdAt } : { id:op.id, thread_id:op.threadId, content:op.content, created_at:op.createdAt };
    const { error } = await supabase.from(initial ? "trade_threads" : "trade_thread_updates").upsert(row, { onConflict:"id" });
    if (error) throw error;
    if (uploaded.length) {
      const { error:e2 } = await supabase.from("trade_thread_media").upsert(uploaded.map(m => ({ ...m, [initial ? "thread_id" : "update_id"]:op.id })), { onConflict:"id" });
      if (e2) throw e2;
    }
    return { error:null };
  } catch (e) { return { error:fail(e).error }; }   // lo subido se conserva: el reintento lo reutiliza
}

// Editar el texto de la publicación inicial ("thread") o de un update; queda marcado como editado.
export async function updatePost(kind, id, content) {
  try {
    const table = kind === "thread" ? "trade_threads" : "trade_thread_updates";
    const { data, error } = await supabase.from(table).update({ content, edited_at:new Date().toISOString() }).eq("id", id).select().single();
    if (error) throw error;
    return { data, error:null };
  } catch (e) { return fail(e); }
}
// ── Edición de adjuntos ─────────────────────────────────────────
// Regla: un archivo de Storage solo se borra si NINGUNA fila lo referencia. Antes de subir o quitar, sus rutas se anotan
// en el dispositivo; si algo queda a medias (fallo de red, app cerrada), se revisan más tarde con la misma regla.
const QUEUE = "px:trade-thread-cleanup", STALE = 60 * 60 * 1000, active = new Set();
const readQueue = () => { try { return JSON.parse(localStorage.getItem(QUEUE)) || {}; } catch { return {}; } };
const writeQueue = q => { try { localStorage.setItem(QUEUE, JSON.stringify(q)); } catch { /* sin almacenamiento */ } };
const enqueuePaths = paths => { const q = readQueue(); paths.forEach(p => { q[p] = Date.now(); }); writeQueue(q); };

async function removeUnreferenced(paths) {
  if (!paths.length) return;
  try {
    const { data, error } = await supabase.from("trade_thread_media").select("storage_path").in("storage_path", paths);
    if (error || !data) return;                       // ante la duda no se borra
    const used = new Set(data.map(m => m.storage_path)), free = paths.filter(p => !used.has(p));
    if (free.length && (await supabase.storage.from(BUCKET).remove(free)).error) return;
    const q = readQueue(); paths.forEach(p => delete q[p]); writeQueue(q);
  } catch { /* se reintentará */ }
}
export const cleanPendingFiles = () => removeUnreferenced(Object.entries(readQueue()).filter(([p, at]) => !active.has(p) && Date.now() - at > STALE).map(([p]) => p));

// Guarda texto y adjuntos. `original`: adjuntos al empezar a editar. `items`: los finales, en orden.
export async function editPostFiles({ tradeId, kind, id, content, original, items }) {
  const folder = `${await uid()}/${tradeId}/${kind === "thread" ? "thread" : "updates"}`;
  const fresh = items.filter(x => !x.existing).map(x => {
    const ext = (x.file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
    return { ...x, path:`${folder}/${id}-${x.id}.${ext}` };
  });
  const keep = new Set(items.map(x => x.id)), removed = original.filter(m => !keep.has(m.id));
  const newPaths = fresh.map(x => x.path), paths = [...newPaths, ...removed.map(m => m.storage_path).filter(Boolean)];
  enqueuePaths(paths); paths.forEach(p => active.add(p));
  let sent = false;
  try {
    const rows = {};
    for (const x of fresh) {
      const { data, error } = await supabase.storage.from(BUCKET).upload(x.path, x.file, { upsert:true, cacheControl:"3600", contentType:x.file.type || "application/octet-stream" });
      if (error) throw error;
      rows[x.id] = { id:x.id, type:x.kind, url:"", storage_path:data.path, file_name:x.file.name, mime_type:x.file.type || null, size_bytes:x.file.size };
    }
    sent = true;
    const { error } = await supabase.rpc("edit_trade_thread_post", { p_kind:kind, p_id:id, p_content:content, p_media:items.map(x => rows[x.id] || { id:x.id }), p_remove:removed.map(m => m.id) });
    if (error) throw error;
    await removeUnreferenced(paths);                  // confirmado: se borran los quitados; los nuevos quedan referenciados
    return { error:null };
  } catch (e) {
    // Si la base de datos respondió con un error (o ni se llegó a enviar), no cambió nada: limpiar lo recién subido.
    // Sin respuesta no se sabe si se guardó: no se toca nada y se revisa más tarde.
    if (!sent || e?.code) await removeUnreferenced(paths);
    return { error:fail(e).error };
  } finally { paths.forEach(p => active.delete(p)); }
}

// Eliminar una publicación: se borran sus filas (en cascada, también los updates si es la inicial) y sus archivos de Storage.
export async function deletePost(kind, id, storagePaths) {
  try {
    const table = kind === "thread" ? "trade_threads" : "trade_thread_updates";
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) throw error;
    await removeFiles(storagePaths);
    return { data:true, error:null };
  } catch (e) { return fail(e); }
}

// Al eliminar un trade las filas se borran en cascada; los archivos de Storage se retiran aquí.
export async function deleteThreadMedia(tradeId) {
  const { data } = await fetchThread(tradeId);
  if (data) await removeFiles([...data.media, ...data.updates.flatMap(u => u.media)].map(m => m.storage_path));
}
