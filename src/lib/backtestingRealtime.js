// Sincronización en tiempo real de Backtesting con Supabase Realtime (postgres_changes).
//
//  · UNA sola suscripción para toda la sección (un canal, seis tablas), compartida por contador de usos: navegar entre
//    secciones, documentos o sesiones no crea suscripciones nuevas, y se cierra sola cuando Backtesting se desmonta.
//  · Cada evento actualiza SOLO la entrada afectada de lib/backtestingStore (el store sigue siendo la única fuente de la interfaz).
//    Lo que no está cargado se ignora: se pedirá, ya actualizado, cuando haga falta.
//  · Los ecos de lo que escribe este mismo dispositivo son inofensivos: se ignora lo que ya está reflejado o es más antiguo.
//  · Thread: sus tres tablas se reflejan refrescando SOLO el thread afectado (una consulta, agrupando ráfagas).
//  · Si se pierde la conexión: reconexión con espera creciente y, al volver, los datos cargados se marcan como pendientes de
//    revalidar (se refrescan los que están a la vista y el resto al usarse). No se invalida toda la caché a ciegas.
//  · Protección de formularios: este módulo solo toca el store. Los formularios con cambios sin guardar conservan su propio
//    estado y avisan del conflicto (ver BacktestingTradeDocument y BacktestingRules).
import { supabase } from "./supabaseClient";
import { sessionsRes, tradesRes, rulesRes, threadsRes, SESSIONS, upsertTrade } from "./backtestingStore";

const TABLES = ["backtesting_sessions", "backtesting_trades", "backtesting_rules", "backtesting_threads", "backtesting_thread_updates", "backtesting_thread_media"];
const CHANNEL = "backtesting-sync", TEARDOWN_MS = 500, THREAD_BATCH_MS = 350, MAX_BACKOFF_MS = 30000;

const time = v => { const t = Date.parse(v); return Number.isFinite(t) ? t : 0; };
const older = (incoming, existing) => !!incoming?.updated_at && !!existing?.updated_at && time(incoming.updated_at) < time(existing.updated_at);
const same = (row, cached) => !!cached && Object.keys(row).every(k => JSON.stringify(cached[k]) === JSON.stringify(row[k]));   // la fila ya está reflejada

// ── Sesiones, trades y reglas: se aplican en su sitio ─────────────────────────
const patchSessionCount = (id, fn) => sessionsRes.update(SESSIONS, l => l.map(s => s.id === id ? { ...s, trades_count:fn(s.trades_count || 0) } : s));

function onSession(type, row, old) {
  if (type === "DELETE") {
    const id = old?.id; if (!id) return;
    (tradesRes.get(id).data || []).forEach(t => threadsRes.invalidate(t.id));
    tradesRes.invalidate(id); rulesRes.invalidate(id);
    sessionsRes.update(SESSIONS, l => l.filter(s => s.id !== id));
    return;
  }
  sessionsRes.update(SESSIONS, l => {
    const cur = l.find(s => s.id === row.id);
    if (!cur) return [{ trades_count:0, ...row }, ...l];
    if (older(row, cur) || same(row, cur)) return l;                  // más antiguo o ya reflejado (eco de nuestra escritura)
    return l.map(s => s.id === row.id ? { ...s, ...row } : s);       // conserva trades_count: el evento no lo trae
  });
}

function onTrade(type, row, old) {
  if (type === "DELETE") {
    const id = old?.id; if (!id) return;
    threadsRes.invalidate(id);
    let sid = old.session_id, found = false;
    for (const [key, e] of tradesRes.entries()) {
      if (e.data?.some(t => t.id === id)) { found = true; sid = key; tradesRes.update(key, l => l.filter(t => t.id !== id)); }
    }
    if (found) patchSessionCount(sid, () => tradesRes.get(sid).data.length);
    else if (sid) patchSessionCount(sid, n => Math.max(0, n - 1));
    else sessionsRes.revalidate(SESSIONS);                            // sin pistas de a qué sesión pertenecía: se refresca solo la lista
    return;
  }
  const sid = row.session_id, list = tradesRes.get(sid).data;
  if (list) {
    const cur = list.find(t => t.id === row.id);
    if (cur && (older(row, cur) || same(row, cur))) return;           // más antiguo o ya reflejado (eco de nuestra escritura)
    tradesRes.update(sid, l => upsertTrade(l, cur ? { ...cur, ...row } : row));   // conserva lo que el evento no trae
    patchSessionCount(sid, () => tradesRes.get(sid).data.length);
  } else if (type === "INSERT") patchSessionCount(sid, n => n + 1);
}

function onRules(type, row, old) {
  if (type === "DELETE") {
    for (const [key, e] of rulesRes.entries()) if (e.data?.id === old?.id) rulesRes.setData(key, null);
    return;
  }
  const e = rulesRes.get(row.session_id);
  if (e.data === undefined) return;                                   // no cargadas: se pedirán al abrirlas
  if (e.data && (older(row, e.data) || same(row, e.data))) return;
  rulesRes.setData(row.session_id, e.data ? { ...e.data, ...row } : row);
}

// ── Thread: se refresca solo el afectado ──────────────────────────────────────
const pending = new Set();
let batchTimer = null;
function refreshThread(tradeId) {
  pending.add(tradeId);
  if (batchTimer) return;
  batchTimer = setTimeout(() => { batchTimer = null; const ids = [...pending]; pending.clear(); ids.forEach(id => threadsRes.revalidate(id)); }, THREAD_BATCH_MS);
}
const cachedThreads = () => threadsRes.entries().filter(([, e]) => e.data);
const findThread = pred => cachedThreads().find(([, e]) => pred(e.data));

function onThread(type, row, old) {
  if (type === "DELETE") { const hit = findThread(t => t.id === old?.id); if (hit) refreshThread(hit[0]); return; }
  const tradeId = row.trade_id, e = threadsRes.get(tradeId);
  if (e.data === undefined) return;                                   // ese thread no está cargado
  if (e.data && same(row, e.data)) return;                            // ya reflejado (p. ej. lo acabamos de publicar nosotros)
  refreshThread(tradeId);
}
function onUpdate(type, row, old) {
  const id = type === "DELETE" ? old?.id : row.id, threadId = type === "DELETE" ? null : row.thread_id;
  const hit = threadId ? findThread(t => t.id === threadId) : findThread(t => t.updates?.some(u => u.id === id));
  if (!hit) return;
  const cur = hit[1].data.updates?.find(u => u.id === id);
  if (type === "DELETE" ? !cur : same(row, cur)) return;
  refreshThread(hit[0]);
}
function onMedia(type, row, old) {
  const id = type === "DELETE" ? old?.id : row.id;
  const owns = t => t.media?.some(m => m.id === id) || t.updates?.some(u => u.media?.some(m => m.id === id));
  const hit = type === "DELETE" ? findThread(owns)
    : findThread(t => (row.thread_id && t.id === row.thread_id) || (row.update_id && t.updates?.some(u => u.id === row.update_id)));
  if (!hit) return;
  const cur = [...(hit[1].data.media || []), ...(hit[1].data.updates || []).flatMap(u => u.media || [])].find(m => m.id === id);
  if (type === "DELETE" ? !cur : same(row, cur)) return;
  refreshThread(hit[0]);
}

const HANDLERS = { backtesting_sessions:onSession, backtesting_trades:onTrade, backtesting_rules:onRules, backtesting_threads:onThread, backtesting_thread_updates:onUpdate, backtesting_thread_media:onMedia };
export function applyChange(table, payload) {
  try { HANDLERS[table]?.(payload.eventType, payload.new || {}, payload.old || {}); }
  catch (e) { console.error("Realtime:", table, e); }    // un evento mal formado no debe romper la sincronización
}

// ── Conexión ──────────────────────────────────────────────────────────────────
let users = 0, channel = null, closing = false, wasDown = false, connectedAt = 0, backoff = 0, retry = null, teardown = null, listening = false;

function connect() {
  clearTimeout(retry); retry = null; closing = false;
  const startedAt = Date.now(), ch = supabase.channel(CHANNEL);
  TABLES.forEach(table => ch.on("postgres_changes", { event:"*", schema:"public", table }, p => applyChange(table, p)));
  ch.subscribe(status => {
    if (ch !== channel) return;                                       // canal ya sustituido
    if (status === "SUBSCRIBED") {
      clearTimeout(retry); retry = null; backoff = 0; connectedAt = Date.now();
      // Lo cargado antes de estar suscritos (o durante una caída) pudo perder cambios: se revalida, sin tirar la caché.
      [sessionsRes, tradesRes, rulesRes, threadsRes].forEach(r => r.markStale(wasDown ? Infinity : startedAt));
      wasDown = false;
    } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || (status === "CLOSED" && !closing)) {
      wasDown = true; scheduleRetry();
    }
  });
  channel = ch;
}
function scheduleRetry() {
  if (retry || !users) return;
  retry = setTimeout(() => { retry = null; if (users) { drop(); connect(); } }, Math.min(MAX_BACKOFF_MS, 1000 * 2 ** backoff++));
}
function drop() { const ch = channel; channel = null; closing = true; if (ch) supabase.removeChannel(ch); }
const nudge = () => { if (users && wasDown) { clearTimeout(retry); retry = null; drop(); connect(); } };   // vuelve la red / la pestaña: sin esperar al plazo
const onVisible = () => { if (document.visibilityState === "visible") nudge(); };
function listen(on) {
  if (typeof window === "undefined" || listening === on) return;
  listening = on;
  const f = on ? "addEventListener" : "removeEventListener";
  window[f]("online", nudge);
  document[f]("visibilitychange", onVisible);
}

// Abre (o reutiliza) la sincronización. Devuelve la función que libera este uso; con 0 usos se cierra todo.
export function startBacktestingRealtime() {
  users++; clearTimeout(teardown); teardown = null;
  if (!channel && !retry) { listen(true); connect(); }
  let done = false;
  return () => {
    if (done) return; done = true;
    if (--users > 0) return;
    teardown = setTimeout(() => { teardown = null; if (users) return; clearTimeout(retry); retry = null; clearTimeout(batchTimer); batchTimer = null; pending.clear(); listen(false); wasDown = false; drop(); }, TEARDOWN_MS);
  };
}
