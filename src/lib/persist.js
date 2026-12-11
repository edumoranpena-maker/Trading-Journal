// Persistencia temporal de PulseX. Dos capas independientes en localStorage:
//  A) Estado de interfaz por sección: caduca a los 30 min de abandonarla.
//  B) Borradores de formularios: NO caducan; solo se borran al guardar o descartar.
// Todo es JSON pequeño, por eso no hace falta IndexedDB. Datos ilegibles se descartan.
import { useState, useEffect, useRef, useCallback } from "react";

export const TTL = 30 * 60 * 1000;
const PREFIX = "px:v1:";
const read = k => {
  try { const r = JSON.parse(localStorage.getItem(PREFIX + k)); if (r && r.v === 1) return r; } catch { /* corrupto */ }
  drop(k); return null;
};
const write = (k, o) => { try { localStorage.setItem(PREFIX + k, JSON.stringify({ v:1, ...o })); } catch { /* sin espacio */ } };
function drop(k) { try { localStorage.removeItem(PREFIX + k); } catch { /* nada */ } }

// ── A. Estado de interfaz por sección ─────────────────────────────
// `left` = momento en que se abandonó; `seen` = última actividad (cubre cierres sin aviso).
const stale = s => Date.now() - (s.left ?? s.seen ?? 0) > TTL;
export const freshUI = section => { const s = read("ui:" + section); return s && !stale(s) ? s : null; };
export function enterSection(section) {
  const s = read("ui:" + section);
  if (s && stale(s)) drop("ui:" + section);
  else if (s) write("ui:" + section, { ...s, left:null, seen:Date.now() });
}
export function leaveSection(section) { const s = read("ui:" + section); if (s) write("ui:" + section, { ...s, left:Date.now() }); }
export function touchSection(section) { const s = freshUI(section); if (s && s.left == null) write("ui:" + section, { ...s, seen:Date.now() }); }
export function setUI(section, patch) {
  const s = freshUI(section) || {};
  write("ui:" + section, { ...s, ...(typeof patch === "function" ? patch(s) : patch), seen:Date.now() });
}
export const dropUI = section => drop("ui:" + section);
export const setLastSection = tab => write("last", { tab, at:Date.now() });
export const getLastSection = () => { const l = read("last"); return l && Date.now() - l.at <= TTL ? l.tab : null; };

export function usePersistentState(section, key, init) {
  const [v, setV] = useState(() => freshUI(section)?.values?.[key] ?? (typeof init === "function" ? init() : init));
  const set = useCallback(x => setV(prev => {
    const next = typeof x === "function" ? x(prev) : x;
    setUI(section, s => ({ values:{ ...s.values, [key]:next } }));
    return next;
  }), [section, key]);
  return [v, set];
}

// Reintenta hasta que la página tenga altura suficiente; se cancela si el usuario interactúa.
export function restoreScroll(y) {
  if (!y) return () => {};
  let tries = 0;
  const events = ["wheel", "touchstart", "keydown"];
  const stop = () => { clearInterval(timer); events.forEach(e => window.removeEventListener(e, stop)); };
  const timer = setInterval(() => { window.scrollTo(0, y); if (Math.abs(window.scrollY - y) < 2 || ++tries > 20) stop(); }, 100);
  events.forEach(e => window.addEventListener(e, stop, { passive:true }));
  return stop;
}

// ── B. Borradores ─────────────────────────────────────────────────
export const getDraft = id => read("draft:" + id);
export const saveDraft = (id, base, value) => write("draft:" + id, { at:Date.now(), base, value });
export const dropDraft = id => drop("draft:" + id);

// Como useState, pero el valor se guarda como borrador mientras difiera del inicial.
// `base` identifica la versión guardada sobre la que se editó: si cambió, el borrador
// no se aplica solo (queda en `pending` para que el usuario decida).
export function useDraftState(id, base, makeInitial) {
  const baseKey = JSON.stringify(base ?? null);
  const first = useRef(null);
  if (!first.current) {
    const init = makeInitial(), d = getDraft(id), same = d && d.base === baseKey;
    first.current = { init, initKey:JSON.stringify(init), value:same ? d.value : init, pending:d && !same ? d : null, restored:!!same };
  }
  const { initKey } = first.current;
  const [f, setF] = useState(first.current.value);
  const [pending, setPending] = useState(first.current.pending);
  const [restored, setRestored] = useState(first.current.restored);
  useEffect(() => {
    if (pending) return;                       // no pisar un borrador que aún no se ha resuelto
    if (JSON.stringify(f) === initKey) dropDraft(id); else saveDraft(id, baseKey, f);
  }, [f, pending, id, baseKey, initKey]);
  const dirty = !!pending || JSON.stringify(f) !== initKey;
  return [f, setF, {
    restored, pending, dirty,
    clear:   () => dropDraft(id),
    discard: () => { dropDraft(id); setF(first.current.init); setPending(null); setRestored(false); },
    keep:    () => { setF(pending.value); setPending(null); setRestored(true); },
  }];
}
