// Gestor de capas superpuestas (modales, paneles, selectores).
// Cada capa abierta añade una entrada al historial; Atrás cierra la última capa en lugar de cambiar de sección.
// Uso en cualquier componente:   useOverlay(abierto, () => cerrar());
//   · si cerrar() devuelve false, la capa se mantiene abierta (p. ej. cambios sin guardar).
// La profundidad se guarda en location.state.pxDepth; la URL no cambia. Solo App llama a useOverlayHost().
import { useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate } from "react-router";

const stack = [];                       // capas abiertas, la última arriba
const host = { navigate:null, location:null };
let pops = 0, timer = null;             // entradas de historial por retirar (se agrupan)
let pushedFrom = null;                  // ubicación vigente en el último push (aún sin actualizar)
let keep = null;                        // URL que debe sobrevivir al retirar entradas (p. ej. cambio de pestaña)

const depthOf = location => location?.state?.pxDepth || 0;
function pushEntry() {
  const { pathname, search, state } = host.location;
  pushedFrom = host.location;
  host.navigate(pathname + search, { state:{ ...state, pxDepth:stack.length } });
}
function open(entry) {
  stack.push(entry);
  if (pops > 0) pops--;                 // cerrar una capa y abrir otra a la vez reutiliza la entrada
  else pushEntry();
}
function release() {                    // cierre desde la interfaz: retira su entrada del historial
  if (timer) return;
  timer = setTimeout(() => { timer = null; const n = pops; pops = 0;
    if (!n) return;
    const { pathname, search, state } = host.location;
    keep = { url:pathname + search, state };
    host.navigate(-n);
  }, 0);
}

export const hasLayers = () => stack.length > 0;   // hay un modal, menú, visor o composer abierto
export const layerCount = () => stack.length;      // cuántas capas hay abiertas (el documento de Trades cuenta como una propia)

export function useOverlayHost() {
  const navigate = useNavigate(), location = useLocation();
  host.navigate = navigate; host.location = location;
  const first = useRef(true), last = useRef(0);
  useEffect(() => {
    const depth = depthOf(location);
    if (keep) {   // la capa se cerró porque se navegó con replace: conservar ese destino tras retroceder
      const { url, state } = keep; keep = null;
      if (location.pathname + location.search !== url) navigate(url, { replace:true, state:{ ...state, pxDepth:depth } });
    }
    if (!first.current && depth === last.current) return;   // la profundidad no cambió: no es un Atrás
    last.current = depth;
    if (depth < stack.length) {         // Atrás (o navegación a otra pantalla): cerrar capas sobrantes
      stack.splice(depth).reverse().forEach(entry => { if (entry.close() === false) open(entry); });
    } else if (depth > stack.length) {  // Adelante hacia una entrada sin capa, o recarga con capa abierta
      if (first.current) navigate(location.pathname + location.search, { replace:true, state:{ ...location.state, pxDepth:stack.length } });
      else navigate(-1);
    }
    first.current = false;
  }, [location]);
}

export function useOverlay(isOpen, onClose) {
  const close = useRef(onClose);
  close.current = onClose;
  const own = useRef(null);
  useEffect(() => {
    if (!isOpen) return;
    const entry = { close:() => close.current() };
    own.current = entry;
    open(entry);
    return () => {
      const i = stack.indexOf(entry);
      if (i < 0) return;                // ya la cerró Atrás
      // Atrás (o cambio de pantalla): la ubicación ya se actualizó y su profundidad bajó; no hay entrada que retirar.
      const byBack = host.location !== pushedFrom && depthOf(host.location) < stack.length;
      stack.splice(i, 1);
      if (!byBack) { pops++; release(); }
    };
  }, [isOpen]);
  return useCallback(() => stack[stack.length - 1] === own.current, []);   // ¿es la capa superior?
}
