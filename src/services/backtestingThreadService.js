// Thread de un trade: publicación inicial + updates, con imágenes y vídeos en Supabase Storage.
// Mecanismo equivalente al de Planation: subir archivos → guardar referencias en tablas relacionadas.
import { supabase } from "../lib/supabaseClient";

const BUCKET = "backtesting-media", MAX_MB = 50;
const fail = e => ({ data:null, error:/edited_at/i.test(e?.message || "") ? "Falta ejecutar supabase/migrations/007_backtesting_thread_edited.sql" : /relation .* does not exist|Could not find the table|Bucket not found/i.test(e?.message || "") ? "Falta ejecutar supabase/migrations/006_backtesting_thread.sql" : (e?.message || String(e)) });
const removeFiles = paths => paths.length ? supabase.storage.from(BUCKET).remove(paths).catch(() => {}) : Promise.resolve();

async function upload(files, folder) {
  const done = [];
  for (const { file, kind } of files) {
    if (file.size > MAX_MB * 1024 * 1024) { await removeFiles(done.map(m => m.storage_path)); throw new Error(`«${file.name}» supera ${MAX_MB} MB.`); }
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${(file.name.split(".").pop() || "bin").toLowerCase()}`;
    const { data, error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert:false, cacheControl:"3600", contentType:file.type });
    if (error) { await removeFiles(done.map(m => m.storage_path)); throw error; }
    done.push({ type:kind, url:supabase.storage.from(BUCKET).getPublicUrl(data.path).data.publicUrl, storage_path:data.path, file_name:file.name });
  }
  return done;
}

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

async function publish(table, ownerKey, row, files, folder) {
  let media = [];
  try {
    media = await upload(files, folder);
    const { data, error } = await supabase.from(table).insert(row).select().single();
    if (error) throw error;
    if (media.length) {
      const { error:e2 } = await supabase.from("backtesting_thread_media").insert(media.map(m => ({ ...m, [ownerKey]:data.id })));
      if (e2) { await supabase.from(table).delete().eq("id", data.id); throw e2; }
    }
    return { data, error:null };
  } catch (e) { await removeFiles(media.map(m => m.storage_path)); return fail(e); }
}
export const createThread = (tradeId, { content, files }) => publish("backtesting_threads", "thread_id", { trade_id:tradeId, content }, files, `${tradeId}/thread`);
export const addUpdate = (tradeId, threadId, { content, files }) => publish("backtesting_thread_updates", "update_id", { thread_id:threadId, content }, files, `${tradeId}/updates`);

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
