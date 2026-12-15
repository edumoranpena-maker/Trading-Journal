// Paso al documento contiguo al seguir desplazando más allá del principio o del final.
// Regla contra saltos: el gesto debe EMPEZAR ya en el borde (la inercia no cuenta) y cada gesto avanza uno.
import { useState, useEffect, useRef } from "react";
import { hasLayers } from "./overlays";

const PULL_TOUCH = 90, PULL_WHEEL = 650, WHEEL_GAP = 500, WHEEL_STEP = 110;   // unas 6 muescas de rueda empujando en el borde
const atTop = () => window.scrollY <= 1;
const atBottom = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
const ownScroll = el => {   // campos, diálogos y zonas con scroll vertical propio
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.matches?.("input,textarea,select,[role=dialog],[role=menu]")) return true;
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
};

export function useDocumentPager({ enabled, prevId, nextId, onGo, ref }) {
  const [pull, setPull] = useState(null);   // { dir, ready }
  const live = useRef({}); live.current = { enabled, prevId, nextId, onGo };
  const moving = useRef(false);
  useEffect(() => {
    let start = null, dir = 0, dist = 0, wheelAt = 0, armed = null, total = 0, idle = null;
    const blocked = t => !live.current.enabled || moving.current || hasLayers() || ownScroll(t);
    const target = d => d > 0 ? live.current.nextId : live.current.prevId;
    const reset = () => { start = null; dir = 0; dist = 0; total = 0; if (ref.current) ref.current.style.transform = ""; setPull(null); };
    const drag = (d, amount, limit) => {
      if (ref.current) ref.current.style.transform = `translateY(${-d * Math.min(amount, limit * 1.6) * (target(d) ? 0.35 : 0.12)}px)`;
      setPull({ dir:d, ready:!!target(d) && amount >= limit });
    };
    const go = d => {
      const id = target(d), el = ref.current;
      reset();
      if (!id || !el) return;
      moving.current = true;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const out = el.animate([{ opacity:1, transform:"none" }, { opacity:0, transform:`translateY(${-d * 48}px)` }], { duration:still ? 0 : 130, easing:"ease-in", fill:"forwards" });
      out.onfinish = () => {
        live.current.onGo(id);
        requestAnimationFrame(() => requestAnimationFrame(() => {   // el documento nuevo ya está montado
          out.cancel();
          ref.current?.animate([{ opacity:0, transform:`translateY(${d * 48}px)` }, { opacity:1, transform:"none" }], { duration:still ? 0 : 200, easing:"ease-out" });
          moving.current = false;
        }));
      };
    };

    const touchStart = e => {
      reset();
      if (e.touches.length !== 1 || blocked(e.target)) return;
      start = { x:e.touches[0].clientX, y:e.touches[0].clientY, top:atTop(), bottom:atBottom() };
    };
    const touchMove = e => {
      if (!start) return;
      if (e.touches.length !== 1) return reset();
      const dx = e.touches[0].clientX - start.x, dy = e.touches[0].clientY - start.y;
      if (!dir) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        const d = dy < 0 ? 1 : -1;
        if (Math.abs(dx) > Math.abs(dy) || !(d > 0 ? start.bottom : start.top)) { start = null; return; }
        dir = d;
      }
      if (e.cancelable) e.preventDefault();
      dist = Math.max(0, -dir * dy);
      drag(dir, dist, PULL_TOUCH);
    };
    const touchEnd = () => { if (dir && dist >= PULL_TOUCH) go(dir); else reset(); };

    const wheel = e => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      const now = Date.now(), d = e.deltaY > 0 ? 1 : -1, fresh = now - wheelAt > WHEEL_GAP;
      wheelAt = now;
      if (fresh) { total = 0; armed = !blocked(e.target) && (d > 0 ? atBottom() : atTop()) ? d : null; }
      if (armed !== d) return;
      total += Math.min(WHEEL_STEP, Math.abs(e.deltaY) * (e.deltaMode === 1 ? 32 : 1));   // un golpe fuerte no cuenta de más
      clearTimeout(idle);
      if (total >= PULL_WHEEL && target(d)) { armed = null; go(d); }   // la inercia restante queda desarmada
      else { drag(d, total, PULL_WHEEL); idle = setTimeout(reset, 600); }
    };

    const events = [["touchstart", touchStart, true], ["touchmove", touchMove, false], ["touchend", touchEnd, true], ["touchcancel", reset, true], ["wheel", wheel, true]];
    events.forEach(([n, f, passive]) => window.addEventListener(n, f, { passive }));
    return () => { clearTimeout(idle); events.forEach(([n, f]) => window.removeEventListener(n, f)); };
  }, []);
  return { pull, go:id => live.current.onGo(id) };
}
