// Renombre de marca: las claves guardadas con el nombre anterior pasan a doersx_*, sin perder datos.
const MOVES = { pulsecore_settings:"doersx_settings", pulsecore_calendar_tz:"doersx_calendar_tz", pulsecore_trackrecord_name:"doersx_trackrecord_name", pulsecore_col_mappings:"doersx_col_mappings", pulsex_avatar:"doersx_avatar" };
try {
  for (const [from, to] of Object.entries(MOVES)) {
    const v = localStorage.getItem(from);
    if (v === null) continue;
    if (localStorage.getItem(to) === null) localStorage.setItem(to, v);
    localStorage.removeItem(from);
  }
} catch { /* sin almacenamiento */ }
