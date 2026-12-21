// Paso continuo al documento contiguo al seguir desplazando más allá del principio o del final.
//
//  · El documento vecino se monta (lo pide `onPreview`) en una capa fija que replica la página y se pega al borde del actual:
//    arrastrar, o girar la rueda, desliza ambos como una sola superficie. Soltar lejos del borde vuelve atrás.
//  · Al confirmar (distancia, golpe seco o rueda completa) se anima hasta el final, se navega y la capa se retira en el
//    mismo fotograma en que el documento real ocupa su lugar (`release`): la capa y el documento real son idénticos.
//  · Reglas contra saltos, como antes: el gesto debe EMPEZAR ya en el borde (la inercia no cuenta) y cada gesto avanza uno.
//  · Sin documento vecino (primero/último) se conserva el tirón elástico con su aviso.
import { useState, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { layerCount } from "./overlays";

const PULL_TOUCH = 90, PULL_WHEEL = 650, WHEEL_GAP = 500, WHEEL_STEP = 110, FLICK = 0.6;   // rueda: unas 6 muescas empujando en el borde
const atTop = () => window.scrollY <= 1;
const atBottom = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
const ownScroll = el => {   // campos, diálogos y zonas con scroll vertical propio
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.matches?.("input,textarea,select,[role=dialog],[role=menu]")) return true;
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
};

// ref: contenedor del documento actual · layerRef: capa del vecino (la pinta quien llama al recibir `onPreview`)
// onPreview({ dir, id, left, width, top, padB, vh } | null) · onGo(id, scrollY): navega (scrollY: dónde aterriza al retroceder)
// baseLayers: capas que pertenecen al propio documento (p. ej. su entrada de «Atrás»); solo las superiores bloquean el gesto.
export function useDocumentPager({ enabled, prevId, nextId, onGo, onPreview, layerRef, ref, baseLayers = 0 }) {
  const [pull, setPull] = useState(null);   // solo para el tirón elástico sin vecino: { dir, ready }
  const live = useRef({}); live.current = { enabled, prevId, nextId, onGo, onPreview, layerRef, baseLayers };
  const moving = useRef(false), api = useRef({});
  useEffect(() => {
    let start = null, dir = 0, dist = 0, vel = 0, tick = null, wheelAt = 0, armed = null, total = 0, idle = null, g = null, raf = 0, abort = null;
    const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const blocked = t => !live.current.enabled || moving.current || layerCount() > live.current.baseLayers || ownScroll(t);
    const target = d => d > 0 ? live.current.nextId : live.current.prevId;

    // Posición de ambas superficies para un avance `dy` (0 → D). Siguiente: el actual sube y el vecino entra por abajo;
    // anterior: el actual baja y el vecino entra por arriba (aparece su final).
    const apply = dy => {
      g.dy = dy;
      if (ref.current) ref.current.style.transform = `translateY(${-g.dir * dy}px)`;
      if (g.layer) g.layer.style.transform = g.dir > 0 ? `translateY(${g.B0 - g.T0 - dy}px)` : `translateY(${g.T0 + dy - g.vh}px)`;
    };
    const begin = d => {
      const el = ref.current, id = target(d);
      if (!el || !id) return null;
      const r = el.getBoundingClientRect(), vh = window.innerHeight, top = r.top + window.scrollY;
      const padB = Math.max(0, document.documentElement.scrollHeight - (top + r.height));
      g = { dir:d, id, T0:top, B0:r.bottom, vh, dy:0, layer:null, D:Math.max(1, d > 0 ? r.bottom - top : vh - top) };
      flushSync(() => live.current.onPreview({ dir:d, id, left:r.left, width:r.width, top, padB, vh }));   // la capa existe antes del siguiente fotograma
      g.layer = live.current.layerRef.current;
      if (!g.layer) { g = null; live.current.onPreview(null); return null; }
      apply(0);
      return g;
    };
    const animate = (to, ms, done) => {
      cancelAnimationFrame(raf);
      const from = g.dy, t0 = performance.now(), dur = reduced() ? 0 : ms;
      const step = now => {
        const p = dur ? Math.min(1, (now - t0) / dur) : 1;
        apply(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        if (p < 1) raf = requestAnimationFrame(step); else done();
      };
      raf = requestAnimationFrame(step);
    };
    const release = () => {   // se retira todo: también lo llama quien aloja el documento cuando el trade ya cambió
      cancelAnimationFrame(raf); clearTimeout(abort); clearTimeout(idle); abort = null;
      if (ref.current) ref.current.style.transform = "";
      const had = g; g = null; moving.current = false; start = null; dir = 0; dist = 0; total = 0; vel = 0; armed = null;
      setPull(null);
      if (had) live.current.onPreview(null);
    };
    const commit = (ms = 260) => {
      if (!g) return;
      const cur = g; moving.current = true; clearTimeout(idle);
      animate(cur.D, ms * Math.max(0.35, (cur.D - cur.dy) / cur.D), () => {
        live.current.onGo(cur.id, cur.dir < 0 && cur.layer ? Math.round(cur.layer.scrollTop) : 0);
        abort = setTimeout(release, 1500);   // la navegación no llegó (bloqueada): se deshace la transición
      });
    };
    const cancel = () => { if (!g) return release(); moving.current = true; clearTimeout(idle); animate(0, 200, release); };
    const rubber = (d, amount, limit) => {   // sin vecino: tirón elástico
      if (ref.current) ref.current.style.transform = `translateY(${-d * Math.min(amount, limit * 1.6) * 0.12}px)`;
      setPull({ dir:d, ready:false });
    };
    api.current = {
      release,
      go: id => {   // el botón «↓ Trade #…»: la misma transición, sin gesto
        const L = live.current, d = id === L.nextId ? 1 : id === L.prevId ? -1 : 0;
        if (!d || moving.current || !L.enabled || layerCount() > L.baseLayers || !ref.current) return L.onGo(id, 0);
        release();
        if (!begin(d)) return L.onGo(id, 0);
        commit(320);
      },
    };

    const touchStart = e => {
      if (moving.current) return;
      if (g) release();
      start = null; dir = 0; dist = 0; vel = 0; setPull(null);
      if (e.touches.length !== 1 || blocked(e.target)) return;
      start = { x:e.touches[0].clientX, y:e.touches[0].clientY, top:atTop(), bottom:atBottom() };
      tick = null;
    };
    const touchMove = e => {
      if (!start) return;
      if (e.touches.length !== 1) return release();
      const dx = e.touches[0].clientX - start.x, dy = e.touches[0].clientY - start.y;
      if (!dir) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        const d = dy < 0 ? 1 : -1;
        if (Math.abs(dx) > Math.abs(dy) || !(d > 0 ? start.bottom : start.top)) { start = null; return; }
        dir = d;
      }
      if (e.cancelable) e.preventDefault();
      const prev = dist; dist = Math.max(0, -dir * dy);
      if (tick) vel = (dist - prev) / Math.max(1, e.timeStamp - tick); tick = e.timeStamp;
      if (!target(dir)) return rubber(dir, dist, PULL_TOUCH);
      if (!g && !begin(dir)) return rubber(dir, dist, PULL_TOUCH);
      apply(Math.min(dist, g.D));
    };
    const touchEnd = () => {
      if (g) return dist >= PULL_TOUCH || (vel > FLICK && dist > 30) ? commit() : cancel();
      release();
    };

    const wheel = e => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      const now = Date.now(), d = e.deltaY > 0 ? 1 : -1, fresh = now - wheelAt > WHEEL_GAP;
      wheelAt = now;
      if (moving.current) return;   // la inercia durante la transición no cuenta (y mantiene «no fresco» el siguiente golpe)
      if (fresh) { total = 0; armed = !blocked(e.target) && (d > 0 ? atBottom() : atTop()) ? d : null; }
      if (armed !== d) return;
      total += Math.min(WHEEL_STEP, Math.abs(e.deltaY) * (e.deltaMode === 1 ? 32 : 1));   // un golpe fuerte no cuenta de más
      clearTimeout(idle);
      if (!target(d) || (!g && !begin(d))) { rubber(d, total, PULL_WHEEL); idle = setTimeout(release, 600); return; }
      apply(Math.min(1, total / PULL_WHEEL) * g.D);   // la rueda hace avanzar la transición de forma proporcional
      if (total >= PULL_WHEEL) { armed = null; commit(180); } else idle = setTimeout(cancel, 600);
    };

    const events = [["touchstart", touchStart, true], ["touchmove", touchMove, false], ["touchend", touchEnd, true], ["touchcancel", release, true], ["wheel", wheel, true]];
    events.forEach(([n, f, passive]) => window.addEventListener(n, f, { passive }));
    return () => { release(); events.forEach(([n, f]) => window.removeEventListener(n, f)); };
  }, []);
  useEffect(() => { if (!enabled) api.current.release?.(); }, [enabled]);
  // El primer montaje puede llamar a release() antes de que el efecto del paginador haya registrado sus funciones.
  return { pull, go:id => api.current.go ? api.current.go(id) : live.current.onGo(id, 0), release:() => api.current.release?.() };
}
