// Sesiones de mercado del Overview. Horarios en EST (hora de Nueva York). `hub` = [longitud, latitud] del mapa.
export const SESSIONS = [
  { id:"Tokyo",    open:19, close:4,  hub:[139.7, 35.7] },
  { id:"London",   open:3,  close:12, hub:[-0.1, 51.5] },
  { id:"New York", open:8,  close:17, hub:[-74.0, 40.7] },
  { id:"Sydney",   open:17, close:2,  hub:[151.2, -33.9] },
];
const strip = v => String(v || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// El campo `sesion` de un trade es texto libre (Asia, Londres, London, Frankfurt, New York, Overlap...). Lo lleva a una de las 4 sesiones del mapa.
// Los trades antiguos con «Overlap (Lon/NY)» se cuentan en New York (la ventana de solape, 08:00–12:00 EST, ocurre con Nueva York abierta).
export function normalizeSession(label) {
  const v = strip(label);
  if (!v) return null;
  if (/overlap/.test(v)) return "New York";
  if (/tok|asia|jap/.test(v)) return "Tokyo";
  if (/syd|sid|austral/.test(v)) return "Sydney";
  if (/lond|frank|europ/.test(v)) return "London";
  if (/new ?york|nueva ?york|\bny\b|nyc/.test(v)) return "New York";
  return null;
}

const hours = s => { const h = new Set(); for (let i = s.open; i !== s.close; i = (i + 1) % 24) h.add(i); return h; };
// Solape más largo con otra sesión, p. ej. { id:"London", h:4 }.
export function overlapOf(id) {
  const me = SESSIONS.find(s => s.id === id); if (!me) return null;
  const mine = hours(me); let best = null;
  SESSIONS.forEach(o => { if (o.id === id) return; const h = [...hours(o)].filter(x => mine.has(x)).length; if (h && (!best || h > best.h)) best = { id:o.id, h }; });
  return best;
}
const pad = n => String(n).padStart(2, "0");
export const rangeLabel = id => { const s = SESSIONS.find(x => x.id === id); return s ? `${pad(s.open)}:00 - ${pad(s.close)}:00 EST` : ""; };
