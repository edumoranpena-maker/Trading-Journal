// Cola de publicaciones del Thread de trades reales (copia de threadOutbox con su propio servicio y almacén).
// Cola de publicaciones del Thread. Vive fuera de los componentes: sobrevive a los cambios de pestaña y al
// desmontaje del Thread. Cada operación (publicación inicial o update) tiene su propio estado y se publica de
// forma independiente: "publishing" → "published" | "error". Reintentar reutiliza ids y archivos (sin duplicados).
import { useSyncExternalStore } from "react";
import { publishOp } from "../services/tradeThreadService";
import { tradeThreadsRes as threadsRes } from "./tradeThreadStore";

let ops = [];
const subs = new Set(), running = {};
const notify = () => { ops = [...ops]; subs.forEach(f => f()); };
const patch = (id, p) => { ops = ops.map(o => o.id === id ? { ...o, ...p } : o); notify(); };
const revoke = o => o.files.forEach(f => f.url && URL.revokeObjectURL(f.url));
const remove = id => { const o = ops.find(x => x.id === id); if (o) { revoke(o); ops = ops.filter(x => x.id !== id); notify(); } };

// crypto.randomUUID solo existe en contextos seguros (https/localhost); en http por red local hace falta un respaldo.
export const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

export const useOutbox = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => ops);

async function run(id) {
  const op = ops.find(o => o.id === id); if (!op) return false;
  patch(id, { status:"publishing", error:null });
  if (op.kind === "update") {   // un update de un hilo aún sin publicar espera a la publicación inicial
    const init = ops.find(o => o.tradeId === op.tradeId && o.kind === "initial" && o.status !== "published");
    if (init && !(init.status === "publishing" && await running[init.id])) { patch(id, { status:"error", error:"La publicación inicial aún no se ha publicado." }); return false; }
  }
  const { error } = await publishOp(ops.find(o => o.id === id));
  if (error) { patch(id, { status:"error", error }); return false; }
  patch(id, { status:"published" });
  threadsRes.load(op.tradeId, { force:true });   // refresca en segundo plano la copia compartida del thread (sigue mostrándose la anterior), aunque el documento ya no esté abierto
  setTimeout(() => remove(id), 3500);
  return true;
}
const start = id => (running[id] = run(id));

export function enqueue({ kind, tradeId, threadId, content, files, minTs = 0 }) {
  const id = uuid();
  const createdAt = new Date(Math.max(Date.now(), minTs + 1)).toISOString();   // orden por momento de envío, no de finalización
  ops = [...ops, { id, kind, tradeId, threadId:kind === "initial" ? id : threadId, content, createdAt, status:"publishing", error:null,
    files:files.map(f => ({ ...f, id:uuid() })) }];
  notify(); start(id); return id;
}
export const retry = id => start(id);
export const discard = id => remove(id);

// Aviso al cerrar la pestaña con envíos en curso o fallidos (los archivos no pueden sobrevivir a una recarga).
if (typeof window !== "undefined") window.addEventListener("beforeunload", e => { if (ops.some(o => o.status !== "published")) { e.preventDefault(); e.returnValue = ""; } });
