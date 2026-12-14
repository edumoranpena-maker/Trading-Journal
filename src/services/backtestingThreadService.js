// Thread de un trade: publicación inicial + updates, con imágenes y vídeos en Supabase Storage.
// Mecanismo equivalente al de Planation: subir archivos → guardar referencias en tablas relacionadas.
import { supabase } from "../lib/supabaseClient";

const BUCKET = "backtesting-media", MAX_MB = 50;
const fail = e => ({ data:null, error:/backtesting_thread_media_type_check|mime_type|size_bytes/i.test(e?.message || "") ? "Falta ejecutar supabase/migrations/008_backtesting_thread_files.sql" : /edited_at/i.test(e?.message || "") ? "Falta ejecutar supabase/migrations/007_backtesting_thread_edited.sql" : /relation .* does not exist|Could not find the table|Bucket not found/i.test(e?.message || "") ? "Falta ejecutar supabase/migrations/006_backtesting_thread.sql" : (e?.message || String(e)) });
const removeFiles = paths => paths.length ? supabase.storage.from(BUCKET).remove(paths).catch(() => {}) : Promise.resolve();

export async function fetchThread(tradeId) {
  try {
    const { data:thread, error } = await supabase.from("backtesting_threads").select("*").eq("trade_id", tradeId).maybeSingle();
    if (error) throw error;
    if (!thread) return { data:null, error:null };
    const { data:updates, error:e2 } = await supabase.from("backtesting_thread_updates").select("*").eq("thread_id", thread.id).order("created_at", { ascending:true });
    if (e2) throw e2;
    const ids = (updates || []).map(u => u.id);
    const [m1, m2] = await Promise.all([
      supabase.from("backtesting_thread_media").select("*").eq("thread_id", thread.id).order("created_at", { ascending:true }),
      ids.length ? supabase.from("backtesting_thread_media").select("*").in("update_id", ids).order("created_at", { ascending:true }) : { data:[] },
    ]);
    if (m1.error || m2.error) throw m1.error || m2.error;
    return { data:{ ...thread, media:m1.data || [], updates:(updates || []).map(u => ({ ...u, media:(m2.data || []).filter(m => m.update_id === u.id) })) }, error:null };
  } catch (e) { return fail(e); }
}

// Publica una operación del outbox (publicación inicial o update) de forma idempotente: los ids, la fecha y las rutas de
// los archivos los fija el cliente, así que reintentar tras un fallo parcial nunca crea duplicados.
export async function publishOp(op) {
  const uploaded = [];
  try {
    const folder = `${op.tradeId}/${op.kind === "initial" ? "thread" : "updates"}`;
    for (const [i, f] of op.files.entries()) {
      const ext = (f.file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
      const path = `${folder}/${op.id}-${f.id}.${ext}`;
      const { data, error } = await supabase.storage.from(BUCKET).upload(path, f.file, { upsert:true, cacheControl:"3600", contentType:f.file.type || "application/octet-stream" });
      if (error) throw error;
      uploaded.push({ id:f.id, type:f.kind, url:supabase.storage.from(BUCKET).getPublicUrl(data.path).data.publicUrl, storage_path:data.path, file_name:f.file.name, mime_type:f.file.type || null, size_bytes:f.file.size, created_at:new Date(Date.parse(op.createdAt) + i).toISOString() });   // conserva el orden del composer
    }
    const initial = op.kind === "initial";
    const row = initial ? { id:op.id, trade_id:op.tradeId, content:op.content, created_at:op.createdAt } : { id:op.id, thread_id:op.threadId, content:op.content, created_at:op.createdAt };
    const { error } = await supabase.from(initial ? "backtesting_threads" : "backtesting_thread_updates").upsert(row, { onConflict:"id" });
    if (error) throw error;
    if (uploaded.length) {
      const { error:e2 } = await supabase.from("backtesting_thread_media").upsert(uploaded.map(m => ({ ...m, [initial ? "thread_id" : "update_id"]:op.id })), { onConflict:"id" });
      if (e2) throw e2;
    }
    return { error:null };
  } catch (e) { return { error:fail(e).error }; }   // lo subido se conserva: el reintento lo reutiliza
}

// Editar el texto de la publicación inicial ("thread") o de un update; queda marcado como editado.
export async function updatePost(kind, id, content) {
  try {
    const table = kind === "thread" ? "backtesting_threads" : "backtesting_thread_updates";
    const { data, error } = await supabase.from(table).update({ content, edited_at:new Date().toISOString() }).eq("id", id).select().single();
    if (error) throw error;
    return { data, error:null };
  } catch (e) { return fail(e); }
}
// Eliminar una publicación: se borran sus filas (en cascada, también los updates si es la inicial) y sus archivos de Storage.
export async function deletePost(kind, id, storagePaths) {
  try {
    const table = kind === "thread" ? "backtesting_threads" : "backtesting_thread_updates";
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
