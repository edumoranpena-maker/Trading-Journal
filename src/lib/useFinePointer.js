// true solo en dispositivos con ratón/trackpad (puntero preciso y hover). Un teléfono con «sitio de escritorio» sigue siendo táctil.
import { useState, useEffect } from "react";
const Q = "(hover: hover) and (pointer: fine)";
export function useFinePointer() {
  const [fine, setFine] = useState(() => window.matchMedia(Q).matches);
  useEffect(() => { const m = window.matchMedia(Q), f = () => setFine(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return fine;
}
