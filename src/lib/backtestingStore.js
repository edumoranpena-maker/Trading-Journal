// Capa de DATOS de Backtesting, en memoria. Es independiente de lib/persist.js (que guarda ESTADO DE INTERFAZ y borradores).
//
//  · Una sola copia de cada dato compartido (sesiones, trades de una sesión, reglas, thread de un trade).
//    Journal, documento de trade y lista de sesiones leen de aquí: ya no hay copias paralelas que sincronizar.
//  · Cache-first: un dato disponible NO se vuelve a pedir. Las consultas en vuelo se comparten (sin duplicados).
//  · Se actualiza por MUTACIÓN LOCAL: cada crear/editar/eliminar escribe aquí el resultado que devolvió Supabase
//    (update / setData / invalidate), así todas las vistas lo ven al instante sin volver a consultar.
//  · Si una mutación ocurre mientras hay una consulta en vuelo, la respuesta antigua se descarta y se repite
//    (la respuesta podría no incluir la mutación y pisarla).
//  · Caduca con el contexto: resetBacktestingMemory() libera todo (30 min fuera de Backtesting). Es solo memoria:
//    no borra nada en Supabase ni borradores; lo siguiente que se necesite se consulta de nuevo.
import { useSyncExternalStore, useEffect } from "react";
import { fetchSessions, fetchRules, fetchTrades } from "../services/backtestingService";
import { fetchThread } from "../services/backtestingThreadService";

// Entrada: { data, error, loading }. data === undefined → aún no cargado (null = cargado y vacío).
const IDLE = Object.freeze({ data:undefined, error:null, loading:false });

function createResource(fetcher) {
  const entries = new Map(), inflight = new Map(), rev = new Map(), subs = new Set();
  let generation = 0;
  const emit = () => subs.forEach(f => f());
  const get = key => (key == null ? IDLE : entries.get(key) || IDLE);
  const put = (key, e) => { entries.set(key, e); emit(); };
  const bump = key => rev.set(key, (rev.get(key) || 0) + 1);

  function load(key, { force = false } = {}) {
    if (inflight.has(key)) return inflight.get(key);
    const cur = get(key);
    if (!force && cur.data !== undefined) return Promise.resolve(cur);
    const gen = generation, at = rev.get(key) || 0;
    put(key, { data:cur.data, error:null, loading:true });
    const p = Promise.resolve().then(() => fetcher(key)).catch(e => ({ data:null, error:e?.message || String(e) })).then(({ data, error }) => {
      inflight.delete(key);
      if (gen !== generation) return get(key);                       // se liberó la memoria mientras tanto
      if ((rev.get(key) || 0) !== at && !error) return load(key, { force:true });   // hubo una mutación: esta respuesta puede ser antigua
      const now = get(key);
      put(key, error ? { data:now.data, error, loading:false } : { data, error:null, loading:false });
      return get(key);
    });
    inflight.set(key, p);
    return p;
  }

  return {
    get, load,
    subscribe: f => { subs.add(f); return () => subs.delete(f); },
    ensure: key => { const e = get(key); if (e.data === undefined && !e.loading && !inflight.has(key)) load(key); },
    // Sustituye el dato (lo que devolvió una escritura en Supabase).
    setData: (key, data) => { bump(key); put(key, { data, error:null, loading:false }); },
    // Cambia el dato en su sitio. Si aún no está cargado no hay nada que parchear (la próxima carga ya lo incluirá).
    update: (key, fn) => { bump(key); const e = get(key); if (e.data === undefined) return undefined; const data = fn(e.data); put(key, { ...e, data, error:null }); return data; },
    // Olvida un dato para que la próxima lectura lo consulte (p. ej. el trade se eliminó).
    invalidate: key => { bump(key); inflight.delete(key); if (entries.delete(key)) emit(); },
    clear: () => { generation++; entries.clear(); inflight.clear(); rev.clear(); emit(); },
  };
}

export const sessionsRes = createResource(() => fetchSessions());
export const tradesRes   = createResource(sessionId => fetchTrades(sessionId));
export const rulesRes    = createResource(sessionId => fetchRules(sessionId));
export const threadsRes  = createResource(tradeId => fetchThread(tradeId));

export const SESSIONS = "all";

// Lectura reactiva + carga bajo demanda. Solo re-renderiza cuando cambia ESTA entrada.
export function useResource(res, key) {
  const entry = useSyncExternalStore(res.subscribe, () => res.get(key));
  const needs = key != null && entry.data === undefined && !entry.loading && !entry.error;
  useEffect(() => { if (needs) res.ensure(key); }, [res, key, needs]);
  return entry;
}

// Mismo orden que la consulta (fecha y hora descendentes; en PostgreSQL DESC los NULL van primero).
const cmp = (a, b) => (b.date || "").localeCompare(a.date || "") || (b.hora == null) - (a.hora == null) || (b.hora || "").localeCompare(a.hora || "");
export function upsertTrade(list, row) {
  const i = list.findIndex(t => t.id === row.id);
  if (i >= 0 && list[i].date === row.date && list[i].hora === row.hora) return list.map(t => t.id === row.id ? row : t);   // misma posición
  return [row, ...list.filter(t => t.id !== row.id)].sort(cmp);
}
export const tradesActions = {
  upsert: (sessionId, row) => tradesRes.update(sessionId, l => upsertTrade(l, row)),
  remove: (sessionId, tradeId) => tradesRes.update(sessionId, l => l.filter(t => t.id !== tradeId)),
};

// Fin del contexto: libera toda la memoria de datos de Backtesting.
export function releaseBacktestingData() { [sessionsRes, tradesRes, rulesRes, threadsRes].forEach(r => r.clear()); }
