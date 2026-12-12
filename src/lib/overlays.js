// Gestor de capas superpuestas (modales, paneles, selectores).
// Cada capa abierta añade una entrada al historial; Atrás cierra la última capa en lugar de cambiar de sección.
// Uso en cualquier componente:   useOverlay(abierto, () => cerrar());
//   · si cerrar() devuelve false, la capa se mantiene abierta (p. ej. cambios sin guardar).
// La profundidad se guarda en location.state.pxDepth; la URL no cambia. Solo App llama a useOverlayHost().
import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";

const stack = [];                       // capas abiertas, la última arriba
const host = { navigate:null, location:null };
let pops = 0, timer = null;             // entradas de historial por retirar (se agrupan)
let pushedFrom = null;                  // ubicación vigente en el último push (aún sin actualizar)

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
  timer = setTimeout(() => { timer = null; const n = pops; pops = 0; if (n) host.navigate(-n); }, 0);
}

export function useOverlayHost() {
  const navigate = useNavigate(), location = useLocation();
  host.navigate = navigate; host.location = location;
  const first = useRef(true), last = useRef(0);
  useEffect(() => {
    const depth = depthOf(location);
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
  useEffect(() => {
    if (!isOpen) return;
    const entry = { close:() => close.current() };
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
}
